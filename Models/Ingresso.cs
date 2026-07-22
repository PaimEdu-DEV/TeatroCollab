using System.ComponentModel.DataAnnotations;

namespace TeatroAPI.Models;

public class Ingresso
{
    public int Id { get; set; }

    [Required]
    [MaxLength(10)]
    public string Assento { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string NomeCliente { get; set; } = string.Empty;

    public int Idade { get; set; }

    public bool Estudante { get; set; }

    public decimal ValorFinal { get; set; }

    public DateTime DataVenda { get; set; }
}
