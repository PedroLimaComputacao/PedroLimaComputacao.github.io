//@ts-check

/**
 * @import {Rateio} from "/js/storage/entities/despesas-repository.js"
 */

import DespesasRepository, { categoriaDespesaToHTML } from "/js/storage/entities/despesas-repository.js";
import FechamentoRepository from "/js/storage/entities/fechamentos-repository.js";
import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";
import sessionService from "/js/storage/session-service.js";
import util, { assert } from "/js/util.js";

const participantesRepository = new ParticipantesRepository();

sessionService.inscrever(sessao => {
    if (!sessao || !sessao.grupoId) return;

    const despesasRepository = new DespesasRepository(sessao.grupoId);
    const fechamentosRepository = new FechamentoRepository(sessao.grupoId);

    const searchParams = new URLSearchParams(window.location.search);
    const despesaId = searchParams.get("id");

    if (!despesaId) {
        window.location.href = "/despesas/";
        return;
    }

    const despesa = despesasRepository.buscarPorId(despesaId);
    if (!despesa) {
        window.location.href = "/despesas/";
        return;
    }

    document.querySelectorAll(".titulo-cell").forEach(el => el.textContent = despesa.titulo);
    document.querySelectorAll(".valor-cell").forEach(el => el.textContent = util.emReais(despesa.valor));
    document.querySelectorAll(".if-pago").forEach(el => el.classList.toggle("hidden", !despesa.pago));
    document.querySelectorAll(".if-not-pago").forEach(el => el.classList.toggle("hidden", despesa.pago));
    document.querySelectorAll(".category-cell").forEach(el => el.innerHTML = categoriaDespesaToHTML(despesa.categoria));
    document.querySelectorAll(".data-cell").forEach(el => el.textContent = util.formatDate(despesa.data));
    document.querySelectorAll(".descricao-cell").forEach(el => el.textContent = despesa.descricao);

    if (despesa.comprovanteLocalStorageKey) {
        const comprovante = localStorage.getItem(despesa.comprovanteLocalStorageKey);
        document.querySelectorAll(".if-comprovante").forEach(el => el.classList.toggle("hidden", !comprovante));
        if (comprovante) {
            document.querySelectorAll("img.receipt-image").forEach(el => {
                assert(el instanceof HTMLImageElement);
                el.src = comprovante;
            });
        }
    } else {
        document.querySelectorAll(".if-comprovante").forEach(el => el.classList.add("hidden"));
    }

    const pagador = participantesRepository.buscarPorId(despesa.pagador);
    document.querySelectorAll(".pagador-nome-cell").forEach(el => el.textContent = pagador?.nome ?? despesa.pagador);

    const rateioList = util.assertNonNull(document.getElementById("despesas-table-body"));
    rateioList.innerHTML = "";

    const allParticipantes = participantesRepository.listarPorGrupoId(sessao.grupoId);

    /**
     * @param {Rateio} rateio 
     * @param {number|null} valorPago 
     */
    function appendRow(rateio, valorPago) {
        const row = document.createElement("tr");
        row.innerHTML = /*html*/`
            <td class="rateio-nome-cell"></td>
            <td class="rateio-vlrateio-cell align-right"></td>
            <td class="rateio-vlpago-cell align-right"></td>
        `;
        const rateioNomeCell = util.assertNonNull(row.querySelector(".rateio-nome-cell"));
        rateioNomeCell.textContent = allParticipantes.find(e => e.id === rateio.participante)?.nome || rateio.participante;
        const rateioVlrateioCell = util.assertNonNull(row.querySelector(".rateio-vlrateio-cell"));
        rateioVlrateioCell.textContent = util.emReais(rateio.valorDevido);
        const rateioVlpagoCell = util.assertNonNull(row.querySelector(".rateio-vlpago-cell"));
        rateioVlpagoCell.textContent = valorPago ? util.emReais(valorPago) : "-";
        rateioList.append(row);
    }

    const rateioPagador = despesa.rateios.find(r => r.participante === despesa.pagador)
        || { participante: despesa.pagador, valorDevido: 0 };
    appendRow(rateioPagador, despesa.valor);
    const demaisRateios = despesa.rateios.filter(r => r !== rateioPagador);
    demaisRateios.forEach(rateio => appendRow(rateio, null));

    document.querySelectorAll(".if-fechado").forEach(el => el.classList.toggle("hidden", !despesa.fechamento));
    document.querySelectorAll(".if-not-fechado").forEach(el => el.classList.toggle("hidden", !!despesa.fechamento));

    if (despesa.fechamento) {
        const fechamento = util.assertNonNull(fechamentosRepository.buscarPorId(despesa.fechamento));
        document.querySelectorAll(".fechamento-data-cell").forEach(el => el.textContent = util.formatDate(fechamento.data));
    } else {
        document.querySelectorAll("a.edit-button-href").forEach(el => {
            assert(el instanceof HTMLAnchorElement);
            el.href = `/despesas/cadastrodedespesa/?edit=${encodeURIComponent(despesaId)}`;
        });
    }
});