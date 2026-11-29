//@ts-check

import DespesasRepository from '/js/storage/entities/despesas-repository.js';
import FechamentoRepository from '/js/storage/entities/fechamentos-repository.js';
import PagamentosRepository, { CRIACAO, STATUS_PAGAMENTO } from '/js/storage/entities/pagamentos-repository.js';
import sessionService from '/js/storage/session-service.js';
import util from '/js/util.js';

sessionService.inscrever(sessao => {
    if (!sessao || !sessao.grupoId) return;

    const fechamentosRepository = new FechamentoRepository(sessao.grupoId);
    const despesasRepository = new DespesasRepository(sessao.grupoId);
    const pagamentosRepository = new PagamentosRepository(sessao.grupoId);

    const allFechamentos = fechamentosRepository.listar();
    const allDespesas = despesasRepository.listar();
    const allPagamentos = pagamentosRepository.listar();

    document.getElementById("no-data")?.classList.toggle("hidden", allFechamentos.length > 0);
    document.getElementById("yes-data")?.classList.toggle("hidden", allFechamentos.length === 0);


    const listaFechamentos = util.assertNonNull(document.getElementById("lista-fechamentos"));
    listaFechamentos.innerHTML = "";
    allFechamentos
        .sort((a, b) => b.data.localeCompare(a.data))
        .forEach(fechamento => {
            const row = document.createElement("tr");
            row.innerHTML = /*html*/`
                <td class="data-fechamento"></td>
                <td class="despesas-inclusas align-right"></td>
                <td class="pagamentos-inclusos align-right"></td>
                <td class="situacao-acertos"></td>
                <td class="acoes">
                    <a class="ver button small">Ver</a>
                </td>
            `;
            //TODO: <button class="small accent">Desfazer</button>
            const dataElement = util.assertNonNull(row.querySelector(".data-fechamento"));
            dataElement.textContent = util.formatDate(fechamento.data);

            const despesasIncluidas = allDespesas.filter(d => d.fechamento === fechamento.id);
            const despesasElement = util.assertNonNull(row.querySelector(".despesas-inclusas"));
            despesasElement.textContent = despesasIncluidas.length.toString();

            const pagamentosFechamento = allPagamentos.filter(p => p.fechamento === fechamento.id);
            const pagamentosIncluidos = pagamentosFechamento.filter(p => p.criacao === CRIACAO.MANUAL);
            const pagamentosElement = util.assertNonNull(row.querySelector(".pagamentos-inclusos"));
            pagamentosElement.textContent = pagamentosIncluidos.length.toString();

            const pagamentosAcertos = pagamentosFechamento.filter(p => p.criacao === CRIACAO.FECHAMENTO);
            const pagos = pagamentosAcertos.filter(p => p.status !== STATUS_PAGAMENTO.PENDENTE); // Inclui substituídos, pois tecnicamente já estão resolvidos
            const acertosElement = util.assertNonNull(row.querySelector(".situacao-acertos"));
            acertosElement.innerHTML = /*html*/`${pagos.length} de ${pagamentosAcertos.length} acertos pagos <i class="fa ${pagos.length === pagamentosAcertos.length ? "fa-check" : "fa-triangle-exclamation"}"></i>`;

            const verButton = util.assertNonNull(row.querySelector(".acoes .ver"));
            verButton.setAttribute("href", `/fechamentos/details/?id=${encodeURIComponent(fechamento.id)}`);

            listaFechamentos.append(row);
        });
});