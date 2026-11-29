// @ts-check

import GroupedRepository from "../grouped-repository.js"
/**
 * @import { Brand, DateString, UUID } from "/js/util.js"
 * @import { Grupo } from "/js/storage/entities/grupos-repository.js"
 * @import { Participante } from "/js/storage/entities/participantes-repository.js"
 * @import { Fechamento } from "/js/storage/entities/fechamentos-repository.js"
 */

/**
 * @typedef {Object} Rateio
 * @property {Brand<UUID, Participante>} participante
 * @property {number} [proporcao]
 * @property {number} valorDevido
 */

/**
 * @typedef {Object} Despesa
 * @property {Brand<UUID, Despesa>} id - ID única.
 * @property {string} titulo - Descrição curta da despesa
 * @property {string} descricao - Descrição longa da despesa, para anotar observações
 * @property {CATEGORIA_DESPESA} categoria - Categoria da despesa, para organização
 * @property {number} valor - Valor da despesa em reais (R$)
 * @property {DateString} data - Data em que ocorreu a despesa
 * @property {Brand<UUID, Participante>} pagador - ID de participante, representando o participante que pagou a despesa
 * @property {boolean} pago - Indica se a despesa foi de fato pada ao estabelecimento
 * @property {TIPO_DE_RATEIO} tipoRateio - Modo escolhido para fazer a divisão da despesa
 * @property {Rateio[]} rateios
 * @property {Brand<UUID, Fechamento>} [fechamento] - ID de fechamento do qual essa despesa participou
 * @property {string} [comprovanteLocalStorageKey] - Chave de armazenamento do comprovante em local storage
 */

/**
 * @readonly
 * @enum {typeof TIPO_DE_RATEIO[keyof typeof TIPO_DE_RATEIO]}
 */
export const TIPO_DE_RATEIO = Object.freeze({
    IGUALITARIO: 'IGUALITARIO',
    PROPORCIONAL: 'PROPORCIONAL',
    PERSONALIZADO: 'PERSONALIZADO',
});

/**
 * @readonly
 * @enum {typeof CATEGORIA_DESPESA[keyof typeof CATEGORIA_DESPESA]}
 */
export const CATEGORIA_DESPESA = Object.freeze({
    ALIMENTACAO: 'ALIMENTACAO',
    LAZER: 'LAZER',
    CONTAS: 'CONTAS',
    TRANSPORTE: 'TRANSPORTE',
    OUTROS: 'OUTROS',
});

/**@param {CATEGORIA_DESPESA} categoria  */
export function categoriaDespesaToHTML(categoria) {
    switch (categoria) {
        case CATEGORIA_DESPESA.ALIMENTACAO:
            return /*html*/`<i class="fa fa-utensils"></i> Alimentação`;
        case CATEGORIA_DESPESA.LAZER:
            return /*html*/`<i class="fa fa-masks-theater"></i> Lazer`;
        case CATEGORIA_DESPESA.CONTAS:
            return /*html*/`<i class="fa fa-file-invoice-dollar"></i> Contas`;
        case CATEGORIA_DESPESA.TRANSPORTE:
            return /*html*/`<i class="fa fa-car"></i> Transporte`;
        case CATEGORIA_DESPESA.OUTROS:
        default:
            return /*html*/`<i class="fa fa-shapes"></i> Outros`;
    }
}

/**
 * Gera a chave de armazenamento do comprovante de uma despesa
 * @returns {string}
 */
export function generateFileKey() {
    return `justaparte:despesas:comprovantes:${crypto.randomUUID()}`;
}

/**@type {Despesa[]} */
const initialExpenses = [
    {
        id: /**@type {Brand<UUID, Despesa>} */ ("despesa-1"),
        titulo: "Comida",
        descricao: "Lorem ipsum dolor sit amet consectetur adipisicing elit. Ea, possimus?",
        categoria: CATEGORIA_DESPESA.ALIMENTACAO,
        valor: 57,
        data: /**@type {DateString}*/ ("2026-02-10"),
        pagador: /**@type {Brand<UUID, Participante>} */ ("participante-pedro"),
        pago: true,
        tipoRateio: TIPO_DE_RATEIO.PERSONALIZADO,
        rateios: [
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-pedro"),
                valorDevido: 20,
            },
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-renato"),
                valorDevido: 17,
            },
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-amanda"),
                valorDevido: 20,
            },
        ],
    },
    {
        id: /**@type {Brand<UUID, Despesa>} */ ("despesa-2"),
        titulo: "Aluguel",
        descricao: "Maxime corrupti quisquam suscipit. Quisquam facere maxime rerum exercitationem aut?",
        categoria: CATEGORIA_DESPESA.CONTAS,
        valor: 1227,
        data: /**@type {DateString}*/ ("2026-02-12"),
        pagador: /**@type {Brand<UUID, Participante>} */ ("participante-renato"),
        pago: false,
        tipoRateio: TIPO_DE_RATEIO.PROPORCIONAL,
        rateios: [
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-pedro"),
                proporcao: 3,
                valorDevido: 122.7
            },
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-renato"),
                proporcao: 7,
                valorDevido: 286.3
            },
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-amanda"),
                proporcao: 10,
                valorDevido: 409
            },
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-caio"),
                proporcao: 5,
                valorDevido: 204.5
            },
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-gabriel"),
                proporcao: 5,
                valorDevido: 204.5
            },
        ],
    },
    {
        id: /**@type {Brand<UUID, Despesa>} */ ("despesa-3"),
        titulo: "Netflix",
        descricao: "Illum, recusandae deserunt saepe quis incidunt vel magnam deleniti vero.",
        categoria: CATEGORIA_DESPESA.LAZER,
        valor: 25,
        data: /**@type {DateString}*/ ("2026-02-15"),
        pagador: /**@type {Brand<UUID, Participante>} */ ("participante-amanda"),
        pago: true,
        tipoRateio: TIPO_DE_RATEIO.IGUALITARIO,
        rateios: [
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-amanda"),
                valorDevido: 12.5,
            },
            {
                participante: /**@type {Brand<UUID, Participante>} */ ("participante-gabriel"),
                valorDevido: 12.5,
            },
        ],
    }
];

/**
 * @extends {GroupedRepository<Despesa>}
 */
export default class DespesasRepository extends GroupedRepository {
    /**
     * @param {Brand<UUID, Grupo>} groupId 
     */
    constructor(groupId) {
        super(groupId, "despesas", initialExpenses);
    }

    /**
     * @override
     * @returns {(a: Despesa, b: Despesa) => number}
     */
    get defaultSorting() {
        return (a, b) => b.data.localeCompare(a.data);
    }

    listarNaoFechados() {
        return this.listar().filter(despesa => !despesa.fechamento);
    }
}
