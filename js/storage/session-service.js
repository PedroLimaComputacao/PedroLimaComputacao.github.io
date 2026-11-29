// @ts-check

/**
 * @import {Usuario} from "/js/storage/entities/usuarios-repository.js" 
 * @import {Brand, UUID} from "js/util.js"
 * @import {Grupo} from "/js/storage/entities/grupos-repository"
 */

/**
 * @typedef {Object} Sessao
 * @property {Brand<UUID, Usuario>} userId
 * @property {string} nome
 * @property {string} sobrenome
 * @property {string} email
 * @property {Brand<UUID, Grupo>} [grupoId]
 */

const SESSION_KEY = "justaparte:sessao";

/**
 * @typedef {(s: Sessao|null) => void} InscricaoCB
 */

/**@type {Set<InscricaoCB>} */
const inscricoes = new Set();

/**
 * @param {Sessao|null} sessao 
 */
function broadcastSessao(sessao) {
    inscricoes.forEach(cb => cb(sessao));
}

const sessionService = {
    /**
     * @param {Usuario} usuario 
     * @param {boolean} lembrarUsuario
     * @param {boolean} silent
     * @returns {Sessao}
     */
    iniciarSessao(usuario, lembrarUsuario = false, silent = false) {
        if (!usuario || !usuario.id) {
            throw new TypeError("Um usuário válido é necessário para iniciar a sessão.");
        }

        this.encerrarSessao(true);

        const sessao = {
            userId: usuario.id,
            nome: usuario.nome,
            sobrenome: usuario.sobrenome,
            email: usuario.email,
        };

        const storage = lembrarUsuario ? localStorage : sessionStorage;

        storage.setItem(SESSION_KEY, JSON.stringify(sessao));

        if (!silent) {
            broadcastSessao(sessao);
        }

        return sessao;
    },

    /**
     * @returns {[Sessao, Storage]|[null, null]}
     */
    obterSessaoWithStorage() {
        /**
         * @param {Storage} storage 
         * @returns {Sessao|null}
         */
        function lerSessao(storage) {
            const dados = storage.getItem(SESSION_KEY);

            if (!dados) {
                return null;
            }

            try {
                return JSON.parse(dados);
            } catch (error) {
                storage.removeItem(SESSION_KEY);
                return null;
            }
        }

        const local = lerSessao(localStorage);

        if (local)
            return [local, localStorage];

        const session = lerSessao(sessionStorage);

        if (session)
            return [session, sessionStorage];

        return [null, null];
    },

    obterSessao() {
        return this.obterSessaoWithStorage()[0];
    },

    /**
     * Inscreva-se para observar modificações na sessão.
     * Cobre apenas modificações feitas por outros métodos deste serviço, não vigia alterações feitas diretamente nos storages do navegador.
     * @param {InscricaoCB} callback 
     * @returns {void}
     */
    inscrever(callback) {
        if (inscricoes.has(callback)) return;
        inscricoes.add(callback);
        console.log("Contagem de inscrições", inscricoes.size);
        callback(this.obterSessao());
    },

    /**
     * @param {InscricaoCB} callback 
     */
    desinscrever(callback) {
        inscricoes.delete(callback);
    },

    possuiSessao() {
        return this.obterSessao() !== null;
    },

    encerrarSessao(silent = false) {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);

        if (!silent) {
            broadcastSessao(null);
        }
    },

    /**
     * @param {Partial<Sessao>} novosDados 
     * @param {boolean} silent 
     * @returns {void}
     */
    editarSessao(novosDados, silent = false) {
        const [sessao, storage] = this.obterSessaoWithStorage();

        if (!sessao || !storage)
            return;

        const newSessao = { ...sessao, ...novosDados };
        storage.setItem(SESSION_KEY, JSON.stringify(newSessao));

        if (!silent) {
            broadcastSessao(newSessao);
        }
    },
};

export default sessionService;
