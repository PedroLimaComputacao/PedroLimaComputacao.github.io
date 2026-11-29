//@ts-check

import Repository from "../repository.js";
import sessionService from "/js/storage/session-service.js";

/**
 * @readonly
 * @enum {typeof STATUS_CONVITE[keyof typeof STATUS_CONVITE]}
 */
export const STATUS_CONVITE = Object.freeze({
    PENDENTE: "PENDENTE",
    ACEITO: "ACEITO",
    RECUSADO: "RECUSADO"
});

/**
 * @import {Brand, UUID} from "/js/util.js"
 * @import {Sessao} from "/js/storage/session-service.js"
 * @import {Grupo} from "/js/storage/entities/grupos-repository.js"
 * @import {Usuario} from "/js/storage/entities/usuarios-repository.js"
 */

/**
 * @typedef {Object} Participante
 * @property {Brand<UUID, Participante>} id
 * @property {Brand<UUID, Grupo>} grupo
 * @property {Brand<UUID, Usuario>} [usuario]
 * @property {string} nome
 * @property {{
 *   email: string,
 *   status: STATUS_CONVITE,
 *   usuarioConvidou: Brand<UUID, Usuario>
 * }} [convite]
 */


const grupo1 =/**@type {Brand<UUID, Grupo>} */ ("grupo-1");

/**
 * @type {Participante[]}
 */
const initialParticipants = [
    {
        id: /**@type {Brand<UUID, Participante>} */ ("participante-amanda"),
        grupo: grupo1,
        usuario: /**@type {Brand<UUID, Usuario>} */ ("usuario-amanda"),
        nome: "Amanda Nonato",
    },
    {
        id: /**@type {Brand<UUID, Participante>} */ ("participante-caio"),
        grupo: grupo1,
        usuario: /**@type {Brand<UUID, Usuario>} */ ("usuario-caio"),
        nome: "Caio Dias",
    },
    {
        id: /**@type {Brand<UUID, Participante>} */ ("participante-gabriel"),
        grupo: grupo1,
        usuario: /**@type {Brand<UUID, Usuario>} */ ("usuario-gabriel"),
        nome: "Gabriel Tomaz",
    },
    {
        id: /**@type {Brand<UUID, Participante>} */ ("participante-pedro"),
        grupo: grupo1,
        usuario: /**@type {Brand<UUID, Usuario>} */ ("usuario-pedro"),
        nome: "Pedro Lima",
    },
    {
        id: /**@type {Brand<UUID, Participante>} */ ("participante-renato"),
        grupo: grupo1,
        usuario: /**@type {Brand<UUID, Usuario>} */ ("usuario-renato"),
        nome: "Renato Barbosa",
    },
];

/**
 * @extends {Repository<Participante>}
 */
export default class ParticipantesRepository extends Repository {
    constructor() {
        super("participantes", initialParticipants);
    }

    /**
     * @override
     * @returns {(a: Participante, b: Participante) => number}
     */
    get defaultSorting() {
        return (a, b) => a.nome.localeCompare(b.nome);
    }

    /**
     * 
     * @param {string} usuarioId 
     * @returns {Participante[]}
     */
    listarPorUsuarioId(usuarioId) {
        const lista = this.listar();
        return lista.filter(e => e.usuario === usuarioId);
    }

    /**
     * 
     * @param {string} grupoId 
     * @returns {Participante[]}
     */
    listarPorGrupoId(grupoId) {
        const lista = this.listar();
        return lista.filter(e => e.grupo === grupoId);
    }

    /**
     * @param {Sessao} sessao 
     */
    buscarPorSessao(sessao) {
        const lista = this.listar();
        if (!sessao || !sessao.grupoId) return null;
        return lista.find(p => p.grupo === sessao.grupoId && p.usuario === sessao.userId) ?? null;
    }

    /**
     * @param {Brand<UUID, Participante>} participanteId 
     * @returns {boolean} Retorna verdadeiro se algo mudou ou falso se nada foi feito
     */
    aceitarConvite(participanteId) {
        const participante = this.buscarPorId(participanteId);
        if (!participante || !participante.convite || participante.usuario) return false;
        const sessao = sessionService.obterSessao();
        if (!sessao || !sessao.email || participante.convite?.status !== "PENDENTE" || participante.convite?.email !== sessao.email) return false;
        participante.usuario = sessao.userId;
        participante.convite.status = "ACEITO";
        this.atualizar(participanteId, participante);
        return true;
    }

    /**
     * @param {Brand<UUID, Participante>} participanteId 
     * @returns {boolean} Retorna verdadeiro se algo mudou ou falso se nada foi feito
     */
    recusarConvite(participanteId) {
        const participante = this.buscarPorId(participanteId);
        if (!participante || !participante.convite || participante.usuario) return false;
        const sessao = sessionService.obterSessao();
        if (!sessao || !sessao.email || participante.convite.email !== sessao.email) return false;
        participante.convite.status = STATUS_CONVITE.RECUSADO;
        this.atualizar(participanteId, participante);
        return true;
    }
}
