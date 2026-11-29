//@ts-check

import util, { assert } from "/js/util.js";
import { statusPagamentoToString } from "/js/storage/entities/pagamentos-repository.js";
import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";

export const ITENS_FECHAMENTO_SESSION_KEY = "justaparte:novo-fechamento:itens";

/**
 * @import {Despesa} from "/js/storage/entities/despesas-repository.js"
 * @import {Pagamento} from "/js/storage/entities/pagamentos-repository.js"
 * @typedef {{tipo:"despesa"} & Despesa | {tipo:"pagamento"} & Pagamento} FechamentoItem
 */

export default {

    /**
     * @param {Despesa[]} despesas 
     * @param {Pagamento[]} pagamentos 
     * @returns {FechamentoItem[]}
     */
    mergeItems(despesas, pagamentos) {
        return [
            ...despesas.map(d => ({ ...d, tipo: /**@type {const} */("despesa") })),
            ...pagamentos.map(p => ({ ...p, tipo: /**@type {const} */("pagamento") }))
        ].sort((a, b) => a.data.localeCompare(b.data))
    },

    /**
     * @param {FechamentoItem} item 
     * @param {ParticipantesRepository} [participantesRepository = new ParticipantesRepository()] 
     * @returns {HTMLTableRowElement}
     */
    itemToTable(item, participantesRepository = new ParticipantesRepository()) {
        const tableRow = document.createElement("tr");

        tableRow.innerHTML = /*html*/`
            <td>${item.tipo === "despesa" ? "Despesa" : "Pagamento"}</td>
            <td>${item.data ? util.formatDate(item.data) : ""}</td>
            <td class="item-description"></td>
            <td class="white-space-nowrap">${util.emReais(item.valor)}</td>
            <td class="item-status"></td>
        `;

        const descriptionCell = util.assertNonNull(tableRow.querySelector(".item-description"));
        const statusCell = util.assertNonNull(tableRow.querySelector(".item-status"));

        if (item.tipo === "despesa") {
            descriptionCell.textContent = item.titulo;
            statusCell.textContent = item.pago ? "Pago" : "Não Pago";
            if (!item.pago)
                tableRow.classList.add("accent");
        } else {
            descriptionCell.innerHTML = /*html*/`<span class="pagador-span"></span> <i class="fa fa-arrow-right"></i> <span class="recebedor-span"></span>`;
            util.assertNonNull(descriptionCell.querySelector(".pagador-span")).textContent = participantesRepository.buscarPorId(item.pagador)?.nome ?? item.pagador;
            util.assertNonNull(descriptionCell.querySelector(".recebedor-span")).textContent = participantesRepository.buscarPorId(item.recebedor)?.nome ?? item.recebedor;

            statusCell.textContent = statusPagamentoToString(item.status);
        }

        return tableRow;
    }
}