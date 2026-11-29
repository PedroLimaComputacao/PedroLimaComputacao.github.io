// @ts-check

import DespesasRepository from "./entities/despesas-repository.js";
import PagamentosRepository, { STATUS_PAGAMENTO } from "./entities/pagamentos-repository.js";
import ParticipantesRepository from "./entities/participantes-repository.js";
import UsuariosRepository from "./entities/usuarios-repository.js";

/**
 * @import {Sessao} from "./session-service.js";
 * @import {Despesa} from "/js/storage/entities/despesas-repository.js";
 * @import {Pagamento} from "/js/storage/entities/pagamentos-repository.js";
 * @import {Participante} from "/js/storage/entities/participantes-repository.js"
 */

/**
 * @readonly
 * @enum {typeof TIPO_PENDENCIA[keyof typeof TIPO_PENDENCIA]}
 */
export const TIPO_PENDENCIA = Object.freeze({
    DESPESA_NAO_PAGA: "DESPESA_NAO_PAGA",
    PAGAMENTO_PENDENTE: "PAGAMENTO_PENDENTE",
    CONVITE_GRUPO: "CONVITE_GRUPO",
});

const usuariosRepository = new UsuariosRepository();
const participantesRepository = new ParticipantesRepository();

export default class PendingItemsService {
    /**
     * @param {Sessao} sessao 
     */
    constructor(sessao) {
        this.sessao = sessao;
        /** @type {DespesasRepository|null} */
        this.despesasRepository = this.sessao.grupoId && new DespesasRepository(this.sessao.grupoId) || null;
        /** @type {PagamentosRepository|null} */
        this.pagamentosRepository = this.sessao.grupoId && new PagamentosRepository(this.sessao.grupoId) || null;
        this.participante = participantesRepository.buscarPorSessao(this.sessao);
        this.usuario = usuariosRepository.buscarPorId(sessao.userId);
    }

    pendenciasPorTipo() {
        return {
            [TIPO_PENDENCIA.DESPESA_NAO_PAGA]: this.listarDespesasNaoPagas(),
            [TIPO_PENDENCIA.PAGAMENTO_PENDENTE]: this.listarPagamentosPendentes(),
            [TIPO_PENDENCIA.CONVITE_GRUPO]: this.listarConvitesGrupo()
        }
    }

    countPendencias() {
        return Object.entries(this.pendenciasPorTipo()).reduce((p, [, s]) => p + s.length, 0)
    }

    listarDespesasNaoPagas() {
        return this.despesasRepository?.listar().filter(d => d.pagador === this.participante?.id && !d.pago) || [];
    }

    listarPagamentosPendentes() {
        return this.pagamentosRepository?.listar().filter(p => p.pagador === this.participante?.id && p.status === STATUS_PAGAMENTO.PENDENTE) || [];
    }

    listarConvitesGrupo() {
        return participantesRepository.listar().filter(p => p.convite && p.convite.email === this.usuario?.email && p.convite.status === "PENDENTE");
    }
}

/** @typedef {ReturnType<PendingItemsService["pendenciasPorTipo"]>} PendenciasPorTipo */