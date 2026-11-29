//@ts-check

/**
 * @import {PendenciasPorTipo, TipoPendencia} from "/js/storage/pending-items-service.js";
 * @import {Participante} from "/js/storage/entities/participantes-repository.js"
 */

import GruposRepository from "/js/storage/entities/grupos-repository.js";
import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";
import PendingItemsService, { TIPO_PENDENCIA } from "/js/storage/pending-items-service.js";
import sessionService from "/js/storage/session-service.js";
import util, { assert } from "/js/util.js";


/**@type {PendenciasPorTipo|undefined} */
let pendencias;

const participantesRepository = new ParticipantesRepository();
const gruposRepository = new GruposRepository();

sessionService.inscrever(sessao => {
    if (!sessao || !sessao.grupoId) return;
    const pendenciasService = util.assertNonNull(new PendingItemsService(sessao));
    pendencias = pendenciasService.pendenciasPorTipo();
    const nenhumaPendencia = Object.entries(pendencias).every(([, s]) => s.length === 0);

    const nenhumaPendenciaSessionElement = util.assertNonNull(document.getElementById("nenhuma-pendencia"));
    const despesasNaoPagasSessionElement = util.assertNonNull(document.getElementById("despesas-nao-pagas"));
    const pagamentoPendentesSessionElement = util.assertNonNull(document.getElementById("pagamento-pendentes"));
    const convitesGrupoSessionElement = util.assertNonNull(document.getElementById("convites-grupo"));

    if (nenhumaPendencia) {
        nenhumaPendenciaSessionElement.classList.remove("hidden");
        despesasNaoPagasSessionElement.classList.add("hidden");
        pagamentoPendentesSessionElement.classList.add("hidden");
        convitesGrupoSessionElement.classList.add("hidden");
    } else {
        nenhumaPendenciaSessionElement.classList.add("hidden");
        despesasNaoPagasSessionElement.classList.toggle("hidden", pendencias[TIPO_PENDENCIA.DESPESA_NAO_PAGA].length === 0);
        pagamentoPendentesSessionElement.classList.toggle("hidden", pendencias[TIPO_PENDENCIA.PAGAMENTO_PENDENTE].length === 0);
        convitesGrupoSessionElement.classList.toggle("hidden", pendencias[TIPO_PENDENCIA.CONVITE_GRUPO].length === 0);

        const participantes = participantesRepository.listarPorGrupoId(sessao.grupoId);

        if (pendencias[TIPO_PENDENCIA.DESPESA_NAO_PAGA].length > 0) {
            const despesasList = util.assertNonNull(document.getElementById("despesas-list"));
            despesasList.innerHTML = "";
            pendencias[TIPO_PENDENCIA.DESPESA_NAO_PAGA].forEach(despesa => {
                const row = document.createElement("tr");
                row.innerHTML = /*html*/`
                <td class="despesa-cell"></td>
                <td class="valor-cell align-right white-space-nowrap"></td>
                <td class="data-cell align-right"></td>
                <td class="rateio-cell"></td>
                <td class="ações-cell"></td>
            `;
                const despesaCell = util.assertNonNull(row.querySelector(".despesa-cell"));
                despesaCell.textContent = despesa.titulo;
                const valorCell = util.assertNonNull(row.querySelector(".valor-cell"));
                valorCell.textContent = util.emReais(despesa.valor);
                const dataCell = util.assertNonNull(row.querySelector(".data-cell"));
                dataCell.textContent = util.formatDate(despesa.data);
                const rateioCell = util.assertNonNull(row.querySelector(".rateio-cell"));
                rateioCell.textContent = despesa.rateios.map(rateio => {
                    const participante = participantes.find(p => p.id === rateio.participante);
                    return participante?.nome || rateio.participante;
                }).join(", ");
                const acoesCell = util.assertNonNull(row.querySelector(".ações-cell"));
                acoesCell.textContent = "";
                despesasList.append(row);
            })
        }

        if (pendencias[TIPO_PENDENCIA.PAGAMENTO_PENDENTE].length > 0) {
            const pagamentosList = util.assertNonNull(document.getElementById("pagamentos-list"));
            pagamentosList.innerHTML = "";
            pendencias[TIPO_PENDENCIA.PAGAMENTO_PENDENTE].forEach(pagamento => {
                const row = document.createElement("tr");
                row.innerHTML = /*html*/`
                    <td class="recebedor-cell ">Recebedor</td>
                    <td class="valor-cell align-right white-space-nowrap">Valor</td>
                    <td class="data-cell align-right">Data</td>
                    <td class="observacao-cell ">Observação</td>
                    <td class="acoes-cell ">Ações</td>
                `;
                const recebedorCell = util.assertNonNull(row.querySelector(".recebedor-cell"));
                recebedorCell.textContent = participantes.find(p => p.id === pagamento.recebedor)?.nome || pagamento.recebedor;
                const valorCell = util.assertNonNull(row.querySelector(".valor-cell"));
                valorCell.textContent = util.emReais(pagamento.valor);
                const dataCell = util.assertNonNull(row.querySelector(".data-cell"));
                dataCell.textContent = util.formatDate(pagamento.data);
                const observacaoCell = util.assertNonNull(row.querySelector(".observacao-cell"));
                observacaoCell.textContent = pagamento.observacao;
                const acoesCell = util.assertNonNull(row.querySelector(".acoes-cell"));
                acoesCell.textContent = "";

                pagamentosList.append(row);
            })
        }

        if (pendencias[TIPO_PENDENCIA.CONVITE_GRUPO].length > 0) {
            const convites = pendencias[TIPO_PENDENCIA.CONVITE_GRUPO];


            const convitesList = util.assertNonNull(document.getElementById("convites-list"));
            convitesList.innerHTML = "";
            convites.forEach(participante => {
                const grupo = util.assertNonNull(gruposRepository.buscarPorId(participante.grupo));
                const participantes = participantesRepository.listarPorGrupoId(participante.grupo);

                const row = document.createElement("tr");
                row.innerHTML = /*html*/`
                    <td class="nome-cell"></td>
                    <td class="qt-participantes-cell align-right"></td>
                    <td class="acoes-cell">
                        <button class="accept-invite small">Aceitar Convite</button>
                        <button class="decline-invite small accent">Recusar Convite</button>
                    </td>
                `;
                const nomeCell = util.assertNonNull(row.querySelector(".nome-cell"));
                nomeCell.textContent = grupo.nome;
                const qtParticipantesCell = util.assertNonNull(row.querySelector(".qt-participantes-cell"));
                qtParticipantesCell.textContent = participantes.length.toString();

                const aceitarConviteButton = util.assertNonNull(row.querySelector(".accept-invite"));
                assert(aceitarConviteButton instanceof HTMLButtonElement);
                aceitarConviteButton.onclick = () => {
                    if (confirm(`Tem certeza que deseja fazer parte do grupo "${grupo.nome}"?`)) {
                        const success = participantesRepository.aceitarConvite(participante.id);
                        if (success) {
                            sessionService.editarSessao({ grupoId: participante.grupo });
                            window.location.href = "/";
                            return;
                        } else {
                            alert("Algo deu errado! O convite não pode ser aceito.");
                        }
                    }
                };

                const recusarConviteButton = util.assertNonNull(row.querySelector(".decline-invite"));
                assert(recusarConviteButton instanceof HTMLButtonElement);
                recusarConviteButton.onclick = () => {
                    if (confirm(`Tem certeza que deseja recusar o convite para fazer parte do grupo "${grupo.nome}"? Para entrar no grupo no futuro, você precisará receber um novo convite.`)) {
                        const success = participantesRepository.aceitarConvite(participante.id);
                        if (success) {
                            const index = convites.indexOf(participante);
                            if (index !== -1)
                                convites.splice(index, 1);
                            window.location.reload();
                            return;
                        } else {
                            alert("Algo deu errado! O convite não pode ser aceito.");
                        }
                    }
                };

                convitesList.append(row);
            });
        }
    }
})