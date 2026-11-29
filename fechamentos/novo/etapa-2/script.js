// @ts-check

/**
 * @import { Participante } from "/js/storage/entities/participantes-repository.js"
 * @import { Pagamento } from "/js/storage/entities/pagamentos-repository.js"
 * @import { Brand, UUID } from "/js/util.js"
 */

import sessionService from "/js/storage/session-service.js";
import { ITENS_FECHAMENTO_SESSION_KEY } from "/fechamentos/fechamentoUtil.js";
import DespesasRepository from "/js/storage/entities/despesas-repository.js";
import PagamentosRepository, { CRIACAO, STATUS_PAGAMENTO } from "/js/storage/entities/pagamentos-repository.js";
import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";
import util from "/js/util.js";
import FechamentoRepository from "/js/storage/entities/fechamentos-repository.js";

const goBackURL = "/fechamentos/novo";

/**@type {[Brand<UUID, Participante>, { participante: Participante, saldo: number }][]} */
let participantesSaldosTuples;

/**@type {ReturnType<typeof util.calcularTransferenciasMinimas>} */
let acertos;

const participantesRepository = new ParticipantesRepository();
sessionService.inscrever((sessao) => {
    if (!sessao || !sessao.grupoId) return;
    const despesasRepository = new DespesasRepository(sessao.grupoId);
    const pagamentosRepository = new PagamentosRepository(sessao.grupoId);
    const fechamentosRepository = new FechamentoRepository(sessao.grupoId);

    const selectedReferencesJSON = sessionStorage.getItem(ITENS_FECHAMENTO_SESSION_KEY);
    if (!selectedReferencesJSON) {
        window.location.href = goBackURL;
        return;
    }
    /**@type {{ tipo: "despesa"|"pagamento", id: string }[]} */
    let selectedReferences;
    try {
        selectedReferences = JSON.parse(selectedReferencesJSON);
    } catch {
        window.location.href = goBackURL;
        return;
    }

    const hoje = util.getDateString();
    const dateElement = document.getElementById("data-fechamento");
    if (dateElement)
        dateElement.textContent = util.formatDate(hoje);

    const despesasIds = selectedReferences.filter(e => e.tipo === "despesa").map(({ id }) => id);
    const despesas = util.compact(despesasRepository.mapearPorIds(despesasIds));
    const despesasCount = document.getElementById("despesas-count");
    if (despesasCount)
        despesasCount.textContent = despesas.length.toString();

    const pagamentosIds = selectedReferences.filter(e => e.tipo === "pagamento").map(({ id }) => id);
    const pagamentos = util.compact(pagamentosRepository.mapearPorIds(pagamentosIds));
    const pagamentosCount = document.getElementById("pagamentos-count");
    if (pagamentosCount)
        pagamentosCount.textContent = pagamentos.length.toString();

    const participantes = participantesRepository.listarPorGrupoId(sessao.grupoId);

    const participantesSaldosMap = new Map(participantes.map(p => [p.id, { participante: p, saldo: 0 }]));

    let totalMovimentacoes = 0;

    despesas.forEach(d => {
        util.assertNonNull(participantesSaldosMap.get(d.pagador)).saldo -= d.valor;

        d.rateios.forEach(r => {
            util.assertNonNull(participantesSaldosMap.get(r.participante)).saldo += r.valorDevido;
        });

        totalMovimentacoes += d.valor;
    });

    pagamentos.filter(p => p.status === STATUS_PAGAMENTO.REALIZADO).forEach(p => {
        util.assertNonNull(participantesSaldosMap.get(p.pagador)).saldo -= p.valor;
        util.assertNonNull(participantesSaldosMap.get(p.recebedor)).saldo += p.valor;

        totalMovimentacoes += p.valor;
    });

    const totalValoresElement = document.getElementById("total-valores");
    if (totalValoresElement)
        totalValoresElement.textContent = util.emReais(totalMovimentacoes);

    participantesSaldosTuples = Array.from(participantesSaldosMap.entries()).sort(([, a], [, b]) => a.participante.nome.localeCompare(b.participante.nome));

    const summaryList = document.getElementById("summary-list");

    if (summaryList) {
        const maxSaldo = participantesSaldosTuples.reduce((max, [, { saldo }]) => Math.max(max, Math.abs(saldo)), 0);
        participantesSaldosTuples.forEach(([, { participante, saldo }]) => {
            const row = document.createElement("tr");
            row.innerHTML = /*html*/`
                    <td class="nome-participante"></td>
                    <td class="status-participante"></td>
                    <td class="saldo-participante"></td>
                `;
            const nomeParticipanteElement = row.querySelector(".nome-participante");
            if (nomeParticipanteElement)
                nomeParticipanteElement.textContent = participante.nome;
            const statusTd = row.querySelector(".status-participante");
            /**@type {string} */
            let status;
            if (saldo > 0) {
                status = "A pagar";
                row.classList.add("participante-a-pagar");
            } else if (saldo < 0) {
                status = "A receber";
                row.classList.add("participante-a-receber");
            } else {
                status = "Em dia";
                row.classList.add("participante-em-dia");
            }
            if (statusTd)
                statusTd.textContent = status;
            const saldoParticipanteElement = row.querySelector(".saldo-participante");
            if (saldoParticipanteElement instanceof HTMLTableCellElement) {
                saldoParticipanteElement.textContent = util.emReais(Math.abs(saldo));
                const percent = (Math.abs(saldo) / maxSaldo) * 100;
                saldoParticipanteElement.style.backgroundImage = `linear-gradient(to left, ${saldo > 0 ? "var(--color-accent-300)" : "var(--color-secondary-300)"} ${percent}%, var(--color-background) ${percent}%, var(--color-background) 100%)`;
            }

            summaryList.append(row);
        });
    }

    acertos = util.calcularTransferenciasMinimas(participantesSaldosTuples);

    const acertosList = document.getElementById("acertos-list");

    if (acertosList)
        acertos.forEach(acerto => {
            const row = document.createElement("tr");
            row.innerHTML = /*html*/`
                <td class="nome-pagador"></td>
                <td class="nome-recebedor"></td>
                <td class="valor"></td>
            `;

            const nomePagadorElement = row.querySelector(".nome-pagador");
            if (nomePagadorElement) {
                const pagador = participantes.find(p => p.id === acerto.pagador);
                nomePagadorElement.textContent = pagador?.nome || acerto.pagador;
            }

            const nomeRecebedorElement = row.querySelector(".nome-recebedor");
            if (nomeRecebedorElement) {
                const recebedor = participantes.find(p => p.id === acerto.recebedor);
                nomeRecebedorElement.textContent = recebedor?.nome || acerto.recebedor;
            }

            const valorElement = row.querySelector(".valor");
            if (valorElement)
                valorElement.textContent = util.emReais(acerto.valor);

            acertosList.append(row);
        });

    const btnConcluir = document.getElementById("btn-realizar-fechamento");
    if (btnConcluir) {
        const qtPagamentosSpan = btnConcluir.querySelector("#qt-pagamentos");
        if (qtPagamentosSpan)
            qtPagamentosSpan.textContent = acertos.length.toString();

        btnConcluir.onclick = () => {
            const fechamento = fechamentosRepository.criar({
                data: hoje,
            });

            const pagamentosACriar = acertos.map(acerto => {
                /** @type {Omit<Pagamento, "id">} */
                const pagamento = {
                    pagador: acerto.pagador,
                    recebedor: acerto.recebedor,
                    valor: acerto.valor,
                    status: STATUS_PAGAMENTO.PENDENTE,
                    observacao: `Pagamento de acerto, criado automaticamente pelo fechamento do dia ${util.formatDate(hoje)}.`,
                    data: hoje,
                    fechamento: fechamento.id,
                    criacao: CRIACAO.FECHAMENTO,
                }

                return pagamento;
            });

            pagamentosRepository.criarVarios(pagamentosACriar);

            despesas.forEach(d => {
                d.fechamento = fechamento.id;
                despesasRepository.atualizar(d.id, d);
            });
            pagamentos.forEach(p => {
                p.fechamento = fechamento.id;
                if (p.status === STATUS_PAGAMENTO.PENDENTE)
                    p.status = STATUS_PAGAMENTO.SUBSTITUIDO;
                pagamentosRepository.atualizar(p.id, p);
            });

            alert(util.trimLines(`Fechamento criado com sucesso!
                ${despesas.length} despesa(s) foram fechadas
                ${pagamentos.length} pagamento(s) foram fechados
                ${pagamentosACriar.length} pagamento(s) de acerto foram criados`));

            window.location.href = "/fechamentos/"
        }
    }
});