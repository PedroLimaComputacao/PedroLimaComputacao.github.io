//@ts-check

/**
 * @import {Brand, UUID} from "/js/util.js";
 * @import {Despesa} from "/js/storage/entities/despesas-repository.js"
 */

import DespesasRepository from "/js/storage/entities/despesas-repository.js";
import FechamentoRepository from "/js/storage/entities/fechamentos-repository.js";
import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";
import sessionService from "/js/storage/session-service.js";
import util, { assert } from "/js/util.js";

/* ==========================================
 * DADOS
 * ========================================== */

const participantesRepository = new ParticipantesRepository();

sessionService.inscrever(sessao => {
    if (!sessao || !sessao.grupoId) return;

    const participante = participantesRepository.buscarPorSessao(sessao);

    const despesasRepository = new DespesasRepository(sessao.grupoId);
    const fechamentosRepository = new FechamentoRepository(sessao.grupoId);

    let despesas = despesasRepository.listar();

    let despesasFiltradas = [...despesas];

    /* ==========================================
     * INICIALIZAÇÃO
     * ========================================== */

    document.addEventListener(
        "DOMContentLoaded",
        () => {

            configurarEventos();

            renderizarTabela();

        }
    );

    /* ==========================================
     * EVENTOS
     * ========================================== */

    function configurarEventos() {

        const campoPesquisa =
            document.querySelector(
                ".search-panel input"
            );

        const botaoPesquisa =
            document.querySelector(
                ".search-panel button"
            );

        const filtro =
            document.getElementById(
                "filter-paid"
            );

        if (botaoPesquisa) {

            botaoPesquisa.addEventListener(
                "click",
                aplicarFiltros
            );

        }

        if (campoPesquisa) {

            campoPesquisa.addEventListener(
                "keyup",
                event => {
                    const kbEvent = /** @type {KeyboardEvent} */ (event);
                    if (kbEvent.key === "Enter") {
                        aplicarFiltros();
                    }

                }
            );

        }

        if (filtro) {

            filtro.addEventListener(
                "change",
                aplicarFiltros
            );

        }

    }

    /* ==========================================
     * FILTROS
     * ========================================== */

    function aplicarFiltros() {

        const searchInput = document.querySelector(".search-panel input");
        const textoPesquisa =
            searchInput instanceof HTMLInputElement
                ? searchInput.value.trim().toLowerCase() : ""

        const filterPaid = document.getElementById("filter-paid");
        const apenasMinhas =
            filterPaid instanceof HTMLInputElement
                ? filterPaid.checked : false;

        despesasFiltradas =
            despesas.filter(despesa => {

                const pesquisaOk =
                    despesa.titulo
                        .toLowerCase()
                        .includes(textoPesquisa);

                if (apenasMinhas) {
                    const participa =
                        despesa.pagador === participante?.id ||
                        despesa.rateios.some(rateio => rateio.participante === participante?.id);
                    return participa && pesquisaOk;
                }

                return pesquisaOk;

            });

        renderizarTabela();

    }


    /* ==========================================
     * TABELA
     * ========================================== */

    function renderizarTabela() {

        const tbody =
            document.getElementById(
                "despesas-table-body"
            );

        if (!tbody) return;

        tbody.innerHTML = "";

        if (
            despesasFiltradas.length === 0
        ) {

            tbody.innerHTML = `
            <tr>
                <td colspan="9999">
                    Nenhuma despesa encontrada.
                </td>
            </tr>
        `;

            return;
        }

        const allParticipantes = participantesRepository.listarPorGrupoId(sessao.grupoId);

        despesasFiltradas.forEach(
            despesa => {
                const pessoasRateio = [despesa.pagador, ...despesa.rateios.map(r => r.participante)]
                    .filter((v, i, s) => s.indexOf(v) === i).map(id => {
                        const index = allParticipantes.findIndex(p => p.id === id);
                        const participante = allParticipantes[index];
                        return {
                            text: participante.nome[0],
                            className: `user-color-${(index + 1) % 21}`,
                            title: participante.nome,
                        };
                    });
                const objs = pessoasRateio.length <= 4 ? pessoasRateio : [...pessoasRateio.slice(0, 3), { text: `+${pessoasRateio.length - 3}`, className: `user-color-gray`, title: pessoasRateio.map(e => e.title).join(", ") }];
                const tr =
                    document.createElement(
                        "tr"
                    );

                tr.innerHTML = /*html*/`
                    <td>${despesa.titulo}</td>

                    <td class="align-right">
                        ${util.emReais(
                    despesa.valor
                )}
                    </td>

                    <td class="align-right">
                        ${util.formatDate(
                    despesa.data
                )}
                    </td>

                    <td class="align-center">
                        ${despesa.pago
                        ? '<i class="fa fa-square-check"></i>'
                        : '<i class="fa fa-square"></i>'
                    }
                    </td>

                    <td class="pessoas-rateio">
                    </td>

                    <td>
                        ${despesa.fechamento
                        ? util.formatDate(util.assertNonNull(fechamentosRepository.buscarPorId(despesa.fechamento)).data)
                        : "-"}
                        </td>

                    <td class="white-space-nowrap">

                        <a
                            class="button small btn-ver"
                            href="/despesas/detalhes/?id=${encodeURIComponent(despesa.id)}">
                            Ver
                        </a>

                        ${despesa.fechamento ? "" : /*html*/`
                            <button
                                type="button"
                                class="small btn-editar"
                                data-id="${despesa.id}">
                                Editar
                            </button>

                            <button
                                type="button"
                                class="small accent btn-excluir"
                                data-id="${despesa.id}">
                                Excluir
                            </button>
                        `}

                    </td>
                `;

                const pessoasRateioCell = tr.querySelector(".pessoas-rateio");
                assert(pessoasRateioCell instanceof HTMLTableCellElement);

                pessoasRateioCell.append(...objs.map(o => {
                    const div = document.createElement("div");
                    div.textContent = o.text;
                    div.classList.add(o.className);
                    div.title = o.title;

                    return div;
                }))

                tbody.appendChild(tr);

            }
        );

        configurarBotoes();

    }

    /* ==========================================
     * BOTÕES
     * ========================================== */

    function configurarBotoes() {

        document
            .querySelectorAll(".btn-ver")
            .forEach(
                botao => {

                    if (botao instanceof HTMLButtonElement)
                        botao.addEventListener(
                            "click",
                            () => {

                                verDespesa(
                                    /** @type {Brand<UUID, Despesa>} */(botao.dataset.id)
                                );

                            }
                        );

                }
            );

        document
            .querySelectorAll(".btn-editar")
            .forEach(
                botao => {

                    if (botao instanceof HTMLButtonElement)
                        botao.addEventListener(
                            "click",
                            () => {

                                editarDespesa(
                                    /**@type {Brand<UUID, Despesa>} */(botao.dataset.id)
                                );

                            }
                        );

                }
            );

        document
            .querySelectorAll(".btn-excluir")
            .forEach(
                botao => {

                    if (botao instanceof HTMLButtonElement)
                        botao.addEventListener(
                            "click",
                            () => {

                                excluirDespesa(
                                    /**@type {Brand<UUID, Despesa>} */(botao.dataset.id)
                                );

                            }
                        );

                }
            );

    }

    /* ==========================================
     * VER
     * ========================================== */

    /**@param {Brand<UUID, Despesa>} id */
    function verDespesa(id) {

        const despesa =
            despesas.find(
                item => item.id === id
            );

        if (!despesa) {

            alert(
                "Despesa não encontrada."
            );

            return;

        }

        alert(
            `Título: ${despesa.titulo}
Valor: ${util.emReais(despesa.valor)}
Data: ${util.formatDate(despesa.data)}`
        );

    }

    /* ==========================================
     * EDITAR
     * ========================================== */

    /**@param {Brand<UUID, Despesa>} id */
    function editarDespesa(id) {

        const despesa =
            despesas.find(
                item => item.id === id
            );

        if (!despesa) {

            alert(
                "Despesa não encontrada."
            );

            return;

        }

        const novoTitulo =
            prompt(
                "Novo título:",
                despesa.titulo
            );

        if (
            !novoTitulo ||
            novoTitulo.trim() === ""
        ) {
            return;
        }

        despesa.titulo =
            novoTitulo.trim();

        aplicarFiltros();

        alert(
            "Despesa atualizada com sucesso."
        );

    }

    /* ==========================================
     * EXCLUIR
     * ========================================== */

    /**@param {Brand<UUID, Despesa>} id */
    function excluirDespesa(id) {

        const confirmar =
            confirm(
                "Deseja realmente excluir esta despesa?"
            );

        if (!confirmar) {
            return;
        }

        despesas =
            despesas.filter(
                item =>
                    item.id !== id
            );

        despesasRepository.excluir(id);

        aplicarFiltros();

        alert(
            "Despesa excluída com sucesso."
        );

    }
});