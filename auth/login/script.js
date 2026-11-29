import UsuariosRepository from "../../js/storage/entities/usuarios-repository.js";
import sessionService from "../../js/storage/session-service.js";

const logout = new URLSearchParams(window.location.search).get("logout");

if (logout) {
    console.log("Logout requested, clearing session.");
    sessionService.encerrarSessao();
}


document.getElementById("login-form").addEventListener("submit", function login(event) {
    event.preventDefault();
    
    const form = event.target;
    const params = new FormData(form);

    const { email, senha, rememberme } = Object.fromEntries(params.entries());

    if (!email || !senha) {
        alert("Informe um e-mail e uma senha");
        return;
    }

    const repository = new UsuariosRepository();

    const usuario = repository.validarLogin(email, senha);

    if (!usuario) {
        alert("E-mail ou senha inválidos!");
        return;
    }

    sessionService.iniciarSessao(usuario, !!rememberme);

    window.location.href = "/auth/group-select";
});