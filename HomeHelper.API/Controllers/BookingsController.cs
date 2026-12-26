using HomeHelper.Api.Data;
using HomeHelper.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;

namespace HomeHelper.Api.Controllers;

[ApiController]
[Route("api/bookings")]
public class BookingsController : ControllerBase
{
    private readonly AppDbContext _context;

    public BookingsController(AppDbContext context)
    {
        _context = context;
    }

    [Authorize(Roles = "Customer")]
    [HttpPost]
    public async Task<IActionResult> Create(CreateBookingRequest request)
    {
        var customerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (customerId is null)
            return Unauthorized();

        if (request.ScheduledAtUtc <= DateTimeOffset.UtcNow)
            return BadRequest(new { message = "ScheduledAtUtc must be in the future." });

        var address = request.Address.Trim();
        if (address.Length == 0)
            return BadRequest(new { message = "Address cannot be empty." });

        var offer = await _context.HelperServices
            .AsNoTracking()
            .Where(hs => hs.Id == request.HelperServiceId
                         && hs.IsActive
                         && hs.Service!.IsActive)
            .Select(hs => new
            {
                hs.HelperId,
                hs.PricingType,
                hs.Price,
                ServiceName = hs.Service!.Name,
                HelperName = hs.Helper!.FullName
            })
            .FirstOrDefaultAsync();

        if (offer is null)
            return BadRequest(new { message = "Active helper offer not found." });

        if (offer.HelperId == customerId)
            return BadRequest(new { message = "You cannot book your own offer." });

        var booking = new Booking
        {
            CustomerId = customerId,
            HelperServiceId = request.HelperServiceId,
            ScheduledAtUtc = request.ScheduledAtUtc.ToUniversalTime(),
            Address = address,
            Notes = request.Notes?.Trim(),
            PricingType = offer.PricingType,
            PriceAtBooking = offer.Price,
            Status = BookingStatus.Pending
        };

        _context.Bookings.Add(booking);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetById),
            new { id = booking.Id },
            new
            {
                booking.Id,
                booking.HelperServiceId,
                offer.ServiceName,
                offer.HelperName,
                booking.ScheduledAtUtc,
                booking.Address,
                booking.Notes,
                PricingType = booking.PricingType.ToString(),
                booking.PriceAtBooking,
                Status = booking.Status.ToString(),
                booking.CreatedAtUtc
            });
    }

    [Authorize(Roles = "Customer")]
    [HttpGet("mine")]
    public async Task<IActionResult> GetMine()
    {
        var customerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (customerId is null)
            return Unauthorized();

        var bookings = await _context.Bookings
            .AsNoTracking()
            .Where(booking => booking.CustomerId == customerId)
            .OrderByDescending(booking => booking.CreatedAtUtc)
            .Select(booking => new
            {
                booking.Id,
                booking.HelperServiceId,
                ServiceName = booking.HelperService!.Service!.Name,
                HelperName = booking.HelperService.Helper!.FullName,
                booking.ScheduledAtUtc,
                booking.Address,
                booking.Notes,
                PricingType = booking.PricingType.ToString(),
                booking.PriceAtBooking,
                Status = booking.Status.ToString(),
                booking.CreatedAtUtc
            })
            .ToListAsync();

        return Ok(bookings);
    }

    [Authorize(Roles = "Customer,Helper")]
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null)
            return Unauthorized();

        var booking = await _context.Bookings
            .AsNoTracking()
            .Where(booking => booking.Id == id
                              && (booking.CustomerId == userId
                                  || booking.HelperService!.HelperId == userId))
            .Select(booking => new
            {
                booking.Id,
                CustomerName = booking.Customer!.FullName,
                booking.HelperServiceId,
                ServiceName = booking.HelperService!.Service!.Name,
                HelperName = booking.HelperService.Helper!.FullName,
                booking.ScheduledAtUtc,
                booking.Address,
                booking.Notes,
                PricingType = booking.PricingType.ToString(),
                booking.PriceAtBooking,
                Status = booking.Status.ToString(),
                booking.CreatedAtUtc
            })
            .FirstOrDefaultAsync();

        return booking is null ? NotFound() : Ok(booking);
    }

    [Authorize(Roles = "Helper")]
    [HttpGet("requests")]
    public async Task<IActionResult> GetRequests()
    {
        var helperId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (helperId is null)
            return Unauthorized();

        var bookings = await _context.Bookings
            .AsNoTracking()
            .Where(booking => booking.HelperService!.HelperId == helperId)
            .OrderByDescending(booking => booking.CreatedAtUtc)
            .Select(booking => new
            {
                booking.Id,
                CustomerName = booking.Customer!.FullName,
                booking.HelperServiceId,
                ServiceName = booking.HelperService!.Service!.Name,
                booking.ScheduledAtUtc,
                booking.Address,
                booking.Notes,
                PricingType = booking.PricingType.ToString(),
                booking.PriceAtBooking,
                Status = booking.Status.ToString(),
                booking.CreatedAtUtc
            })
            .ToListAsync();

        return Ok(bookings);
    }

    [Authorize(Roles = "Helper")]
    [HttpPatch("{id:int}/accept")]
    public Task<IActionResult> Accept(int id) =>
        UpdateHelperBookingStatus(id, BookingStatus.Accepted);

    [Authorize(Roles = "Helper")]
    [HttpPatch("{id:int}/decline")]
    public Task<IActionResult> Decline(int id) =>
        UpdateHelperBookingStatus(id, BookingStatus.Declined);

    [Authorize(Roles = "Helper")]
    [HttpPatch("{id:int}/complete")]
    public Task<IActionResult> Complete(int id) =>
        UpdateHelperBookingStatus(id, BookingStatus.Completed);

    [Authorize(Roles = "Customer")]
    [HttpPatch("{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id)
    {
        var customerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (customerId is null)
            return Unauthorized();

        var isOwner = await _context.Bookings.AnyAsync(
            booking => booking.Id == id && booking.CustomerId == customerId);
        if (!isOwner)
            return NotFound();

        var updated = await _context.Bookings
            .Where(booking => booking.Id == id
                              && booking.CustomerId == customerId
                              && booking.Status == BookingStatus.Pending)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(booking => booking.Status, BookingStatus.Cancelled));

        if (updated == 0)
            return Conflict(new { message = "Only pending bookings can be cancelled." });

        return NoContent();
    }

    private async Task<IActionResult> UpdateHelperBookingStatus(
        int id, BookingStatus targetStatus)
    {
        var helperId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (helperId is null)
            return Unauthorized();

        var isOwner = await _context.Bookings.AnyAsync(
            booking => booking.Id == id
                       && booking.HelperService!.HelperId == helperId);
        if (!isOwner)
            return NotFound();

        var expectedStatus = targetStatus == BookingStatus.Completed
            ? BookingStatus.Accepted
            : BookingStatus.Pending;

        var updated = await _context.Bookings
            .Where(booking => booking.Id == id
                              && booking.HelperService!.HelperId == helperId
                              && booking.Status == expectedStatus)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(booking => booking.Status, targetStatus));

        if (updated == 0)
        {
            var message = targetStatus == BookingStatus.Completed
                ? "Only accepted bookings can be completed."
                : "Only pending bookings can be accepted or declined.";
            return Conflict(new { message });
        }

        return NoContent();
    }
}

public class CreateBookingRequest
{
    public int HelperServiceId { get; set; }

    public DateTimeOffset ScheduledAtUtc { get; set; }

    [Required]
    [StringLength(500, MinimumLength = 1)]
    public string Address { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Notes { get; set; }
}
