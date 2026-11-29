// @ts-check

import GroupedRepository from "../grouped-repository.js";

/**
 * @import {Brand, DateString, UUID} from "/js/util.js"
 * @import {Fechamento} from "/js/storage/entities/fechamentos-repository.js"
 * @import {Grupo} from "/js/storage/entities/grupos-repository.js"
 * @import {Participante} from "/js/storage/entities/participantes-repository.js"
 */

/**
 * @typedef {Object} Pagamento
 * @property {Brand<UUID, Pagamento>} id
 * @property {Brand<UUID, Participante>} pagador
 * @property {Brand<UUID, Participante>} recebedor
 * @property {number} valor
 * @property {STATUS_PAGAMENTO} status
 * @property {string} observacao
 * @property {DateString} data
 * @property {Brand<UUID, Fechamento>} [fechamento]
 * @property {CRIACAO} criacao
 */

/**
 * @readonly
 * @enum {typeof STATUS_PAGAMENTO[keyof typeof STATUS_PAGAMENTO]}
 */
export const STATUS_PAGAMENTO = Object.freeze({
    REALIZADO: 'REALIZADO',
    PENDENTE: 'PENDENTE',
    SUBSTITUIDO: 'SUBSTITUIDO',
});

/**
 * Mapeia um status de pagamento para uma string legível em português
 * @param {STATUS_PAGAMENTO} status 
 * @returns {string}
 */
export function statusPagamentoToString(status) {
    switch (status) {
        case STATUS_PAGAMENTO.REALIZADO:
            return "Realizado";
        case STATUS_PAGAMENTO.PENDENTE:
            return "Pendente";
        case STATUS_PAGAMENTO.SUBSTITUIDO:
            return "Substituído";
        default:
            console.error(`Status de pagamento desconhecido: ${status}`);
            return "";
    }
}

/**
 * @readonly
 * @enum {typeof CRIACAO[keyof typeof CRIACAO]}
 */
export const CRIACAO = Object.freeze({
    MANUAL: "MANUAL",
    FECHAMENTO: "FECHAMENTO",
})

/**@type {Pagamento[]} */
const initialPayments = [
    {
        id: /**@type {Brand<UUID, Pagamento>} */ ("pagamento-1"),
        pagador: /**@type {Brand<UUID, Participante>} */ ("participante-caio"),
        recebedor: /**@type {Brand<UUID, Participante>} */ ("participante-pedro"),
        valor: 250,
        status: STATUS_PAGAMENTO.PENDENTE,
        observacao: "Caio emprestou R$ 250,00 para Pedro",
        data: /**@type {DateString} */ ("2026-10-08"),
        criacao: CRIACAO.MANUAL,
    },
    {
        id: /**@type {Brand<UUID, Pagamento>} */ ("pagamento-2"),
        pagador: /**@type {Brand<UUID, Participante>} */ ("participante-renato"),
        recebedor: /**@type {Brand<UUID, Participante>} */ ("participante-pedro"),
        valor: 300,
        status: STATUS_PAGAMENTO.REALIZADO,
        observacao: "Renato emprestou R$ 300,00 para Pedro",
        data: /**@type {DateString} */ ("2026-10-02"),
        criacao: CRIACAO.MANUAL,
    },
    {
        id: /**@type {Brand<UUID, Pagamento>} */ ("pagamento-3"),
        pagador: /**@type {Brand<UUID, Participante>} */ ("participante-gabriel"),
        recebedor: /**@type {Brand<UUID, Participante>} */ ("participante-amanda"),
        valor: 150,
        status: STATUS_PAGAMENTO.REALIZADO,
        observacao: "Gabriel emprestou R$ 150,00 para Amanda",
        data: /**@type {DateString} */ ("2026-10-05"),
        criacao: CRIACAO.MANUAL,
    },
    {
        id: /**@type {Brand<UUID, Pagamento>} */ ("pagamento-4"),
        pagador: /**@type {Brand<UUID, Participante>} */ ("participante-amanda"),
        recebedor: /**@type {Brand<UUID, Participante>} */ ("participante-gabriel"),
        valor: 150,
        status: STATUS_PAGAMENTO.REALIZADO,
        observacao: "Amanda pagou R$ 150,00 a Gabriel Tomaz",
        data: /**@type {DateString} */ ("2026-10-15"),
        criacao: CRIACAO.MANUAL,
    },
    {
        id: /**@type {Brand<UUID, Pagamento>} */ ("pagamento-5"),
        pagador: /**@type {Brand<UUID, Participante>} */ ("participante-amanda"),
        recebedor: /**@type {Brand<UUID, Participante>} */ ("participante-caio"),
        valor: 100,
        status: STATUS_PAGAMENTO.REALIZADO,
        observacao: "Amanda pagou R$ 100,00 ao Caio Dias",
        data: /**@type {DateString} */ ("2026-10-02"),
        criacao: CRIACAO.MANUAL,
    }
];

/**@extends {GroupedRepository<Pagamento>} */
export default class PagamentosRepository extends GroupedRepository {
    /**
     * @param {Brand<UUID, Grupo>} groupId 
     */
    constructor(groupId) {
        super(groupId, "pagamentos", initialPayments);
    }

    listarNaoFechados() {
        return this.listar().filter(despesa => !despesa.fechamento);
    }
}
