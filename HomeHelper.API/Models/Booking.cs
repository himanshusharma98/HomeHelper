using System.ComponentModel.DataAnnotations;
using HomeHelper.API.Models;

namespace HomeHelper.Api.Models;

public enum BookingStatus
{
    Pending = 1,
    Accepted = 2,
    Declined = 3,
    Cancelled = 4,
    Completed = 5
}

public class Booking
{
    public int Id { get; set; }

    [Required]
    public string CustomerId { get; set; } = string.Empty;

    public ApplicationUser? Customer { get; set; }

    public int HelperServiceId { get; set; }

    public HelperService? HelperService { get; set; }

    public DateTimeOffset ScheduledAtUtc { get; set; }

    [Required, MaxLength(500)]
    public string Address { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Notes { get; set; }

    public PricingType PricingType { get; set; }

    public decimal? PriceAtBooking { get; set; }

    public BookingStatus Status { get; set; } = BookingStatus.Pending;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
