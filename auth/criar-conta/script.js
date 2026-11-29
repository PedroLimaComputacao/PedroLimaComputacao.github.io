//@ts-check

/**
 * @import { Usuario } from "/js/storage/entities/usuarios-repository"
 */

import UsuariosRepository from "/js/storage/entities/usuarios-repository.js";
import util, { assert, assertType } from "/js/util.js";

const usuariosRepository = new UsuariosRepository();

const form = document.getElementById("signup-form");
assert(form instanceof HTMLFormElement);

form.addEventListener("submit", (e) => {
    e.preventDefault();
    const formData = new FormData(form);

    const email = formData.get("email");
    assert(typeof email === "string");
    const emailValido = util.isValidEmail(email);
    if (!emailValido) {
        alert("E-mail inválido");
        return;
    }

    const senha = formData.get("senha");
    assert(typeof senha === "string");

    const validarSenha = util.validatePassword(senha);
    if (!validarSenha.valid) {
        alert(validarSenha.reason);
        return;
    }

    const confirmarSenha = formData.get("confirmar-senha");
    if (senha !== confirmarSenha) {
        alert("Senhas não coincidem");
        return;
    }

    /**@type {Omit<Usuario, "id">} */
    const novoUsuario = {
        email,
        senha,
        nome: assertType(formData.get("nome"), 'string'),
        sobrenome: assertType(formData.get("sobrenome"), 'string'),
    }

    usuariosRepository.criar(novoUsuario);

    alert("Usuário criado com sucesso");
    window.location.href = "/auth/login/";

});