using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TeatroAPI.Data;
using TeatroAPI.DTOs;
using TeatroAPI.Models;

namespace TeatroAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BilheteriaController : ControllerBase
{
    private const decimal ValorPadrao = 80.00m;
    private readonly AppDbContext _context;

    public BilheteriaController(AppDbContext context)
    {
        _context = context;
    }

    [HttpPost("vender")]
    public async Task<IActionResult> Vender([FromBody] VendaIngressoDto vendaDto)
    {
        string assento = vendaDto.Assento.Trim().ToUpperInvariant();

        bool assentoVendido = await _context.Ingressos
            .AnyAsync(i => i.Assento == assento);

        if (assentoVendido)
        {
            return BadRequest(new { mensagem = "Este assento já foi vendido." });
        }

        decimal valorFinal = CalcularValorFinal(vendaDto.Estudante, vendaDto.Idade);

        var ingresso = new Ingresso
        {
            Assento = assento,
            NomeCliente = vendaDto.NomeCliente.Trim(),
            Idade = vendaDto.Idade,
            Estudante = vendaDto.Estudante,
            ValorFinal = valorFinal,
            DataVenda = DateTime.UtcNow
        };

        _context.Ingressos.Add(ingresso);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // O índice único também impede que duas requisições simultâneas vendam o mesmo assento.
            return BadRequest(new { mensagem = "Este assento já foi vendido." });
        }

        return Ok(new
        {
            mensagem = "Ingresso vendido com sucesso.",
            ingresso.Id,
            ingresso.Assento,
            ingresso.ValorFinal
        });
    }

    [HttpDelete("liberar/{assento}")]
    public async Task<IActionResult> Liberar(string assento)
    {
        string assentoNormalizado = assento.Trim().ToUpperInvariant();
        Ingresso? ingresso = await _context.Ingressos
            .FirstOrDefaultAsync(i => i.Assento == assentoNormalizado);

        if (ingresso is null)
        {
            return NotFound(new { mensagem = "Assento não encontrado." });
        }

        _context.Ingressos.Remove(ingresso);
        await _context.SaveChangesAsync();

        return Ok(new { mensagem = "Assento liberado com sucesso." });
    }

    [HttpGet("assentos")]
    public async Task<ActionResult<IEnumerable<Ingresso>>> ListarAssentosVendidos()
    {
        List<Ingresso> ingressos = await _context.Ingressos
            .AsNoTracking()
            .OrderBy(i => i.Assento)
            .ToListAsync();

        return Ok(ingressos);
    }

    private static decimal CalcularValorFinal(bool estudante, int idade)
    {
        if (estudante)
        {
            return ValorPadrao * 0.50m;
        }

        if (idade >= 60)
        {
            return ValorPadrao * 0.70m;
        }

        return ValorPadrao;
    }
}
