using Microsoft.EntityFrameworkCore;
using TeatroAPI.Models;

namespace TeatroAPI.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Ingresso> Ingressos { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Ingresso>(entity =>
        {
            entity.HasIndex(i => i.Assento).IsUnique();
            entity.Property(i => i.ValorFinal).HasColumnType("decimal(10,2)");
        });
    }
}
