using Cars.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Cars.Infrastructure;

public class DataContext : IdentityDbContext<AppUser, IdentityRole, string>
{
    public DataContext(DbContextOptions<DataContext> options) : base(options)
    {
    }

    public DbSet<Car> Cars => Set<Car>();
    public DbSet<CarPhoto> CarPhotos => Set<CarPhoto>();
    public DbSet<Equipment> Equipment => Set<Equipment>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<CarPhoto>()
            .HasOne(photo => photo.Car)
            .WithMany(car => car.Photos)
            .HasForeignKey(photo => photo.CarId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Entity<Equipment>()
            .HasIndex(item => item.Name)
            .IsUnique();
        builder.Entity<Car>()
            .HasMany(car => car.Equipment)
            .WithMany(item => item.Cars);
    }
}
