// @ts-check

/**
 * @import {FechamentoItem} from "/fechamentos/fechamentoUtil.js";
 */

import sessionService from '/js/storage/session-service.js';
import DespesasRepository from "/js/storage/entities/despesas-repository.js";
import PagamentosRepository from "/js/storage/entities/pagamentos-repository.js";
import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";
import { ITENS_FECHAMENTO_SESSION_KEY } from "/fechamentos/fechamentoUtil.js";
import util, { assert } from "/js/util.js";
import fechamentoUtil from '/fechamentos/fechamentoUtil.js';

// const selectedItems = new Set();

sessionService.inscrever(sessao => {
    if (!sessao || !sessao.grupoId) return;
    const despesasRepository = new DespesasRepository(sessao.grupoId);
    const pagamentosRepository = new PagamentosRepository(sessao.grupoId);
    const participantesRepository = new ParticipantesRepository();

    const despesasNaoFechadas = despesasRepository.listarNaoFechados().map(e => ({ ...e, tipo: /**@type {const} */("despesa") }));
    const pagamentosNaoFechados = pagamentosRepository.listarNaoFechados().map(e => ({ ...e, tipo: /**@type {const} */("pagamento") }));

    const itensNaoFechados = fechamentoUtil.mergeItems(despesasNaoFechadas, pagamentosNaoFechados);

    const semItens = util.assertNonNull(document.getElementById("sem-itens"));
    const comItens = util.assertNonNull(document.getElementById("com-itens"));
    if (itensNaoFechados.length === 0) {
        semItens.classList.remove("hidden");
        comItens.classList.add("hidden");
        return;
    } else {
        semItens.classList.add("hidden");
        comItens.classList.remove("hidden");
    }

    const checkAllCheckbox = util.assertNonNull(document.getElementById("check-all"));
    assert(checkAllCheckbox instanceof HTMLInputElement);

    const listaItens = util.assertNonNull(document.getElementById("lista-itens"));
    listaItens.innerHTML = "";

    itensNaoFechados.forEach(item => {
        const tableRow = fechamentoUtil.itemToTable(item, participantesRepository);
        const checkboxCell = document.createElement("td");
        if (item.tipo === "despesa" && !item.pago) {
            checkboxCell.innerHTML = /*html*/`
                <i class="fa fa-ban"></i>
                `;
            tableRow.title = "Despesas não pagas não podem ser fechadas.";
        } else {
            checkboxCell.innerHTML = /*html*/`
                <label>
                    <input type="checkbox" class="item-checkbox" checked />
                </label>
            `;

            const checkbox = util.assertNonNull(checkboxCell.querySelector(".item-checkbox"));
            assert(checkbox instanceof HTMLInputElement);
            checkbox.dataset.item = JSON.stringify({ tipo: item.tipo, id: item.id });

            checkbox.addEventListener("change", () => {
                const someChecked = Boolean(listaItens.querySelector(".item-checkbox:checked"));
                const someUnchecked = Boolean(listaItens.querySelector(".item-checkbox:not(:checked)"));

                checkAllCheckbox.checked = !someUnchecked;
                checkAllCheckbox.indeterminate = someChecked && someUnchecked;
            });
        }
        tableRow.prepend(checkboxCell);

        listaItens.appendChild(tableRow);
    });

    checkAllCheckbox.addEventListener("change", () => {
        checkAllCheckbox.indeterminate = false;
        const allChecked = checkAllCheckbox.checked;
        const itemCheckboxes = document.querySelectorAll(".item-checkbox");
        itemCheckboxes.forEach((checkbox) => {
            assert(checkbox instanceof HTMLInputElement);
            checkbox.checked = allChecked;
        });
    });

    util.assertNonNull(document.getElementById("next-button")).addEventListener('click', () => {
        const selecionados = Array.from(listaItens.querySelectorAll(".item-checkbox:checked"))
            .map(el => {
                assert(el instanceof HTMLInputElement && el.dataset.item);
                return /** @type {Pick<FechamentoItem, "tipo" | "id">} */ (JSON.parse(el.dataset.item));
            });

        if (selecionados.some(e => e.tipo === 'pagamento' && pagamentosNaoFechados.find(p => p.id === e.id)?.status === 'PENDENTE')) {
            if (!confirm("Alguns pagamentos selecionados estão PENDENTES. Ao realizar o fechamento, pagamentos PENDENTES serão CANCELADOS e desconsiderados no cálculo do acerto. DESEJA CONTINUAR?"))
                return;
        }

        if (selecionados.length === 0) {
            alert("Nenhum item selecionado. Selecione alguns itens para realizar o fechamento.");
            return;
        }

        sessionStorage.setItem(ITENS_FECHAMENTO_SESSION_KEY, JSON.stringify(selecionados));

        window.location.href = "etapa-2";
    });
});