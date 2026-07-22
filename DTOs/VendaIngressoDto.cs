using System.ComponentModel.DataAnnotations;

namespace TeatroAPI.DTOs;

public class VendaIngressoDto
{
    [Required(ErrorMessage = "O nome do cliente é obrigatório.")]
    [MaxLength(100)]
    public string NomeCliente { get; set; } = string.Empty;

    [Required(ErrorMessage = "O assento é obrigatório.")]
    [MaxLength(10)]
    public string Assento { get; set; } = string.Empty;

    [Range(0, 120, ErrorMessage = "A idade deve estar entre 0 e 120 anos.")]
    public int Idade { get; set; }

    public bool Estudante { get; set; }
}
