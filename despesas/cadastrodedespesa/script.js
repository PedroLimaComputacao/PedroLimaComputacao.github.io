// @ts-check

/**
 * @import {Despesa, Rateio} from "/js/storage/entities/despesas-repository.js";
 * @import {Participante} from "/js/storage/entities/participantes-repository.js";
 * @import {Brand, DateString, UUID} from "/js/util.js";
 */

import DespesasRepository, { CATEGORIA_DESPESA, TIPO_DE_RATEIO, categoriaDespesaToHTML, generateFileKey } from "/js/storage/entities/despesas-repository.js";
import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";
import sessionService from "/js/storage/session-service.js";
import util, { assert } from "/js/util.js";

const participantesRepository = new ParticipantesRepository();

function updateRateioTable() {
    /**@type {Rateio[]} */
    const rateios = [];
    const form = document.getElementById("cadastro-form");
    assert(form instanceof HTMLFormElement);
    const formData = new FormData(form);
    const participantesIds = formData.getAll("participante-rateio").map(v => v.toString());
    const rateioList = util.assertNonNull(document.getElementById("rateio-list"));
    rateioList.querySelectorAll("tr").forEach(row => {
        const participanteId = util.assertNonNull(row.dataset.participanteid);
        row.classList.toggle("hidden", !participantesIds.includes(participanteId));
    });
    const tiporateio = formData.get("tiporateio");
    document.querySelectorAll(".rateio-proporcao")
        .forEach(el => el.classList.toggle("hidden", tiporateio !== "PROPORCIONAL"));
    document.querySelectorAll(".rateio-valor-input").forEach(el => {
        assert(el instanceof HTMLInputElement);
        el.readOnly = tiporateio !== "PERSONALIZADO";
    });

    const valorStr = formData.get("valor")?.toString();
    const valor = valorStr && util.reaisToNumber(valorStr) || 0;

    let valorTotal = 0;

    if (tiporateio === "PROPORCIONAL") {
        /**@type {Map<string, number>} */
        const proporcoesMap = new Map();
        let proporcaoTotal = 0;
        participantesIds.forEach(id => {
            const proporcao = Number(formData.get(`rateio-proporcao-${id}`)?.toString() ?? "0");
            proporcoesMap.set(id, proporcao);
            proporcaoTotal += proporcao;
        });
        // const valorPorProporcao = proporcaoTotal ? (valor / proporcaoTotal) : 0;
        participantesIds.forEach(id => {
            const proporcao = util.assertNonNull(proporcoesMap.get(id));
            const novoValor = util.ifNaN(util.normalizar2decimais((valor - valorTotal) * proporcao / proporcaoTotal));
            const rateioValorInput = document.querySelector(`[name="rateio-valor-${id}"]`);
            assert(rateioValorInput instanceof HTMLInputElement);
            rateioValorInput.value = util.emReais(novoValor);
            proporcaoTotal -= proporcao;
            valorTotal += novoValor;
            rateios.push({
                participante:/**@type {Brand<UUID, Participante>} */ (id),
                valorDevido: novoValor,
                proporcao
            });
        });
    } else if (tiporateio === "IGUALITARIO") {
        participantesIds.forEach((id, i) => {
            const novoValor = util.normalizar2decimais((valor - valorTotal) / (participantesIds.length - i));
            const rateioValorInput = document.querySelector(`[name="rateio-valor-${id}"]`);
            assert(rateioValorInput instanceof HTMLInputElement);
            rateioValorInput.value = util.emReais(novoValor);
            valorTotal += novoValor;
            rateios.push({
                participante:/**@type {Brand<UUID, Participante>} */ (id),
                valorDevido: novoValor,
            });
        });
    } else {
        assert(tiporateio === "PERSONALIZADO");
        participantesIds.forEach(id => {
            const valorStr = formData.get(`rateio-valor-${id}`)?.toString();
            const novoValor = util.normalizar2decimais(valorStr && util.reaisToNumber(valorStr) || 0);
            valorTotal += novoValor;
            rateios.push({
                participante:/**@type {Brand<UUID, Participante>} */ (id),
                valorDevido: novoValor,
            });
        });
    }

    document.querySelectorAll(".rateio-valor-total-cell").forEach(el => {
        el.textContent = util.emReais(valorTotal);
    });

    return rateios;
}

async function validarFormulario() {
    const form = document.getElementById("cadastro-form");
    assert(form instanceof HTMLFormElement);
    const formData = new FormData(form);

    /**@type {Partial<Despesa>} */
    const despesa = {};

    const pagador = formData.get("pagador")?.toString();
    if (!pagador) {
        alert("Selecione um responsável.");
        return false;
    } else
        despesa.pagador = /**@type {Brand<UUID, Participante>} */ (pagador);

    const titulo = formData.get("titulo")?.toString().trim();
    if (!titulo) {
        alert("Informe o título.");
        return false;
    } else
        despesa.titulo = titulo;

    const categoria = /** @type {CATEGORIA_DESPESA | undefined} */ (formData.get("categoria")?.toString());
    if (!categoria || !Object.values(CATEGORIA_DESPESA).includes(categoria)) {
        alert("Selecione uma categoria.");
        return false;
    } else
        despesa.categoria = categoria;

    const valorStr = formData.get("valor")?.toString();
    const valor = valorStr && util.reaisToNumber(valorStr);
    if (!valor || valor <= 0) {
        alert("Informe o valor.");
        return false;
    } else
        despesa.valor = valor;

    const dataStr = formData.get("data")?.toString(); // "YYYY-MM-DD"
    assert(/\d{4}-\d{2}-\d{2}/.test(dataStr));
    if (!dataStr) {
        alert("Informe a data.");
        return false;
    } else
        despesa.data = /**@type {DateString} */ (dataStr);

    despesa.descricao = formData.get("descricao")?.toString();

    const tipoRateio = /** @type {TIPO_DE_RATEIO | undefined} */ (formData.get("tiporateio")?.toString());
    if (!tipoRateio || !Object.values(TIPO_DE_RATEIO).includes(tipoRateio)) {
        alert("Selecione um tipo de rateio.");
        return false;
    } else
        despesa.tipoRateio = tipoRateio;

    despesa.pago = Boolean(formData.get("pago"));

    const comprovanteFile = /**@type {File} */ (formData.get("comprovante"));
    if (comprovanteFile) {
        const key = generateFileKey();
        const base64Data = await util.fileToBase64(comprovanteFile);
        localStorage.setItem(key, base64Data);
        despesa.comprovanteLocalStorageKey = key;
    }

    despesa.rateios = updateRateioTable();
    const total = despesa.rateios.reduce((p, v) => p + v.valorDevido, 0);
    if (Math.round(total * 100) !== Math.round(despesa.valor * 100)) {
        alert("O somatório dos valores rateados precisa ser igual ao valor da despesa.");
        return false;
    }

    return /**@type {Despesa} */ (despesa);
}

document.addEventListener("DOMContentLoaded", () => {
    sessionService.inscrever(sessao => {
        if (!sessao || !sessao.grupoId) return;

        const despesasRepository = new DespesasRepository(sessao.grupoId);

        const participantes = participantesRepository.listarPorGrupoId(sessao.grupoId);
        const sessaoParticipante = participantesRepository.buscarPorSessao(sessao);

        const form = util.assertNonNull(document.querySelector(".form-grid"));
        assert(form instanceof HTMLFormElement);

        form.addEventListener("submit", async (e) => {
            e.preventDefault();

            const despesa = await validarFormulario();
            if (despesa) {
                despesasRepository.criar(despesa);

                alert("Despesa cadastrada com sucesso!");

                window.location.href = "/despesas/";
            }
        });

        const pagadorSelect = util.assertNonNull(document.getElementById("pagador-select"));
        pagadorSelect.innerHTML = /*html*/`<option value="">Selecione o Responsável</option>`;
        pagadorSelect.append(
            ...participantes.map(participante => {
                const option = document.createElement("option");
                option.textContent = participante.nome;
                option.value = participante.id;
                return option;
            })
        );

        const categoriaSelect = util.assertNonNull(document.getElementById("categoria-select"));
        categoriaSelect.innerHTML = /*html*/`<option value="">Selecione a Categoria</option>`;
        categoriaSelect.append(
            ...Object.entries(CATEGORIA_DESPESA).map(([, categoria]) => {
                const option = document.createElement("option");
                option.innerHTML = categoriaDespesaToHTML(categoria);
                option.value = categoria;
                return option;
            })
        );

        document.getElementById("valor-input")?.addEventListener("input", util.reaisInput);

        const dataInput = document.getElementById("data-input");
        assert(dataInput instanceof HTMLInputElement);
        dataInput.value = util.getDateString();

        const participantesCheckboxes = util.assertNonNull(document.getElementById("participantes-checkboxes"));
        participantesCheckboxes.innerHTML = "";
        participantesCheckboxes.append(
            ...participantes.map(participante => {
                const label = document.createElement("label");
                const input = document.createElement("input");
                input.type = "checkbox";
                input.name = "participante-rateio";
                input.value = participante.id;
                label.append(input, participante.nome);
                input.checked = sessaoParticipante?.id === participante.id;
                return label;
            })
        );

        const rateioList = util.assertNonNull(document.getElementById("rateio-list"));
        rateioList.innerHTML = "";
        rateioList.append(
            ...participantes.map(participante => {
                const row = document.createElement("tr");
                row.dataset["participanteid"] = participante.id;
                row.innerHTML = /*html*/`
                    <td class="rateio-nome-cell"></td>
                    <td class="rateio-proporcao align-right"><input class="align-right" type="number" name="rateio-proporcao-${participante.id}" value="1" min="0" /></td>
                    <td class="align-right"><input type="text" class="rateio-valor-input align-right" name="rateio-valor-${participante.id}" /></td>
                `;
                const rateioNomeCell = util.assertNonNull(row.querySelector(".rateio-nome-cell"));
                rateioNomeCell.textContent = participante.nome;
                const rateioValorInput = row.querySelector(".rateio-valor-input");
                assert(rateioValorInput instanceof HTMLInputElement);
                rateioValorInput.addEventListener("input", util.reaisInput);
                return row;
            })
        );

        document.querySelectorAll(".trigger-update-rateio").forEach(el => el.addEventListener("change", updateRateioTable));
        updateRateioTable();
    });
});