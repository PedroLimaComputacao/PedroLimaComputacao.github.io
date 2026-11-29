//@ts-check

import fechamentoUtil from '/fechamentos/fechamentoUtil.js';
import DespesasRepository from "/js/storage/entities/despesas-repository.js";
import FechamentoRepository from "/js/storage/entities/fechamentos-repository.js";
import PagamentosRepository, { CRIACAO, statusPagamentoToString } from "/js/storage/entities/pagamentos-repository.js";
import ParticipantesRepository from '/js/storage/entities/participantes-repository.js';
import sessionService from "/js/storage/session-service.js";
import util from "/js/util.js";

const fechamentoId = new URLSearchParams(window.location.search).get("id");
if (!fechamentoId) throw new Error("Esperava um id de fechamento");

const participantesRepository = new ParticipantesRepository();

sessionService.inscrever(sessao => {
    if (!sessao || !sessao.grupoId) return;
    const fechamentosRepository = new FechamentoRepository(sessao.grupoId);
    const despesasRepository = new DespesasRepository(sessao.grupoId);
    const pagamentosRepository = new PagamentosRepository(sessao.grupoId);

    const fechamento = fechamentosRepository.buscarPorId(fechamentoId);
    if (!fechamento) {
        const errorPanel = util.assertNonNull(document.getElementById("error-panel"));
        errorPanel.classList.remove("hidden");
        errorPanel.innerHTML = /*html*/`
            <p>Fechamento não encontrado</p>
            <a class="button" href="/fechamentos/"><i class="fa fa-arrow-left"></i> Voltar</a>
        `;
        util.assertNonNull(document.getElementById("else")).classList.add("hidden");
        return;
    }

    const listaItens = util.assertNonNull(document.getElementById("lista-itens"));
    listaItens.innerHTML = "";
    const despesasIncluidas = despesasRepository.listar().filter(d => d.fechamento === fechamentoId);
    const pagamentos = pagamentosRepository.listar().filter(p => p.fechamento === fechamentoId);
    const pagamentosIncluidos = pagamentos.filter(p => p.criacao === CRIACAO.MANUAL);
    const pagamentosAcertos = pagamentos.filter(p => p.criacao === CRIACAO.FECHAMENTO);

    const itens = fechamentoUtil.mergeItems(despesasIncluidas, pagamentosIncluidos);

    itens.forEach(item => {
        const row = fechamentoUtil.itemToTable(item, participantesRepository);

        listaItens.append(row);
    });

    const listaAcertos = util.assertNonNull(document.getElementById("lista-acertos"));
    listaAcertos.innerHTML = "";

    pagamentosAcertos.forEach(pagamento => {
        const row = document.createElement("tr");
        const [pagador, recebedor] = participantesRepository.mapearPorIds([pagamento.pagador, pagamento.recebedor]);
        row.innerHTML = /*html*/`
            <td class="pagador"></td>
            <td class="recebedor"></td>
            <td class="valor white-space-nowrap"></td>
            <td class="status"></td>
        `;
        const pagadorElement = util.assertNonNull(row.querySelector(".pagador"));
        pagadorElement.textContent = pagador?.nome ?? pagamento.pagador;
        const recebedorElement = util.assertNonNull(row.querySelector(".recebedor"));
        recebedorElement.textContent = recebedor?.nome ?? pagamento.recebedor;
        const valorElement = util.assertNonNull(row.querySelector(".valor"));
        valorElement.textContent = util.emReais(pagamento.valor);
        const statusElement = util.assertNonNull(row.querySelector(".status"));
        statusElement.textContent = statusPagamentoToString(pagamento.status);

        listaAcertos.append(row);
    });
});