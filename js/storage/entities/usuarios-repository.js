// @ts-check

/** @import {Brand, UUID} from "js/util.js" */

/**
 * @typedef {Object} Usuario
 * @property {Brand<UUID, Usuario>} id
 * @property {string} nome
 * @property {string} sobrenome
 * @property {string} email
 * @property {string} senha
 */

import Repository from "../repository.js";

const initialUsers = /**@type {Usuario[]} */ ([
    {
        id: /**@type {Brand<UUID, Usuario>} */ ("usuario-amanda"),
        nome: "Amanda",
        sobrenome: "Nonato",
        email: "amanda.nonato@example.com",
        senha: "1234",
    },
    {
        id: /**@type {Brand<UUID, Usuario>} */ ("usuario-caio"),
        nome: "Caio",
        sobrenome: "Dias",
        email: "caio.dias@example.com",
        senha: "1234",
    },
    {
        id: /**@type {Brand<UUID, Usuario>} */ ("usuario-gabriel"),
        nome: "Gabriel",
        sobrenome: "Tomaz",
        email: "gabriel.tomaz@example.com",
        senha: "1234",
    },
    {
        id: /**@type {Brand<UUID, Usuario>} */ ("usuario-pedro"),
        nome: "Pedro",
        sobrenome: "Lima",
        email: "pedro.lima@example.com",
        senha: "1234",
    },
    {
        id: /**@type {Brand<UUID, Usuario>} */ ("usuario-renato"),
        nome: "Renato",
        sobrenome: "Barbosa",
        email: "renato.barbosa@example.com",
        senha: "1234",
    },
    {
        id: /**@type {Brand<UUID, Usuario>} */ ("usuario-sara"),
        nome: "Sara",
        sobrenome: "Lima",
        email: "sara.lima@example.com",
        senha: "1234",
    },
]);

/**
 * @extends Repository<Usuario>
 */
export default class UsuariosRepository extends Repository {
    constructor() {
        super("usuarios", initialUsers);
    }

    /**
     * @param {string} email 
     * @param {string} senha 
     * @returns {Omit<Usuario, "senha">|false}
     */
    validarLogin(email, senha) {
        const lista = this.listar();
        const usuario = lista.find(e => e.email === email);
        if (!usuario) return false;
        if (usuario.senha !== senha) return false;
        const { senha: _senha, ...usuarioSemSenha } = usuario;
        return usuarioSemSenha;
    }

    /**
     * @param {Omit<Usuario, "id">} usuario 
     * @returns Usuario
     */
    criar(usuario) {
        if (this.buscarPorEmail(usuario.email)) {
            throw new Error("Já existe um usuário com este e-mail.");
        }
        return super.criar(usuario);
    }

    /**
     * @param {string} id 
     * @param {Usuario} usuario 
     * @returns {Usuario|null}
     */
    atualizar(id, usuario) {
        if (this.buscarPorEmail(usuario.email)?.id !== id) {
            throw new Error("Já existe um usuário com este e-mail.");
        }
        return super.atualizar(id, usuario);
    }

    /**
     * @param {string} email 
     * @returns {Usuario|null}
     */
    buscarPorEmail(email) {
        return this.listar().find(e => e.email === email) || null;
    }
}
