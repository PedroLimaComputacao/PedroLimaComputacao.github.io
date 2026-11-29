//@ts-check

import sessionService from '/js/storage/session-service.js';
import GruposRepository from '/js/storage/entities/grupos-repository.js';
import ParticipantesRepository from '/js/storage/entities/participantes-repository.js';
import util, { assert } from '/js/util.js';
import PendingItemsService from '/js/storage/pending-items-service.js';
import UsuariosRepository from '/js/storage/entities/usuarios-repository.js';

function validateSession() {
    const sessao = sessionService.obterSessao();
    if (!sessao) {
        window.location.href = '/auth/login';
    }

    return util.assertNonNull(sessao);
}

window.addEventListener('pageshow', validateSession);
window.addEventListener('popstate', validateSession);
document.addEventListener('visibilitychange', validateSession);
const session = validateSession();

const participantesRepository = new ParticipantesRepository();
const groupRepository = new GruposRepository();
const usuariosRepository = new UsuariosRepository();

const participantes = participantesRepository.listarPorUsuarioId(session.userId);

const gruposIds = participantes.map(p => p.grupo);
const grupos = util.compact(groupRepository.mapearPorIds(gruposIds))
    .sort((a, b) => a.nome.localeCompare(b.nome));

const groupSelect = util.assertNonNull(document.getElementById('group-list'));
grupos.forEach(grupo => {
    const participantes = participantesRepository.listarPorGrupoId(grupo.id);

    const tr = document.createElement('tr');
    tr.innerHTML = /*html*/`
        <td>${grupo.nome}</td>
        <td>${participantes.length}</td>
        <td>${grupo.admin === session.userId ? 'Admin' : 'Membro'}</td>
        <td>
            <button class="small enter-button" aria-label="Selecionar o grupo ${grupo.nome}">
                Entrar
            </button>
        </td>
    `;

    const button = util.assertNonNull(tr.querySelector('.enter-button'));
    button.addEventListener('click', () => {
        sessionService.editarSessao({ grupoId: grupo.id });
        window.location.href = '/';
    });

    groupSelect.appendChild(tr);
});

document.querySelectorAll('.if-some-group').forEach(el => el.classList.toggle("hidden", grupos.length === 0));
document.querySelectorAll('.if-not-some-group').forEach(el => el.classList.toggle("hidden", grupos.length > 0));

const pendingItemsService = new PendingItemsService(session);
const convites = pendingItemsService.listarConvitesGrupo() ?? [];
document.querySelectorAll('.if-some-invite').forEach(el => el.classList.toggle("hidden", convites.length === 0));

if (convites.length > 0) {
    const inviteList = document.getElementById("invite-list");
    assert(inviteList instanceof HTMLTableSectionElement);
    convites.forEach(participante => {
        const row = document.createElement("tr");
        inviteList.append(row);

        row.innerHTML = /*html*/`
            <td><b class="remetente-cell"></b> te convidou para o grupo <b class="group-cell"></b>.</td>
            <td class="acoes-cell" colspan="2">
                <button class="accept-invite small">Aceitar</button>
                <button class="decline-invite small accent">Recusar</button>
            </td>
        `;
        const remetenteCell = util.assertNonNull(row.querySelector(".remetente-cell"));
        const groupCell = util.assertNonNull(row.querySelector(".group-cell"));

        const usuarioRemetente = usuariosRepository.buscarPorId(participante.convite.usuarioConvidou);
        remetenteCell.textContent = `${usuarioRemetente.nome} ${usuarioRemetente.sobrenome}`;

        const grupo = util.assertNonNull(groupRepository.buscarPorId(participante.grupo));
        groupCell.textContent = grupo.nome;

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
    });
}

const createGroupButton = util.assertNonNull(document.querySelector('#create-group-button'));
createGroupButton.addEventListener('click', () => {
    const groupName = prompt('Digite o nome do novo grupo:');
    if (groupName) {
        const newGroup = groupRepository.criar({ nome: groupName, admin: session.userId });
        participantesRepository.criar({ usuario: session.userId, grupo: newGroup.id, nome: `${session.nome} ${session.sobrenome}` });
        sessionService.editarSessao({ grupoId: newGroup.id });
        window.location.href = '/';
    }
});

const logoutButton = util.assertNonNull(document.querySelector('#logout-button'));
logoutButton.addEventListener('click', () => {
    sessionService.encerrarSessao();
    window.location.href = '/auth/login';
});

const welcomeMessage = document.getElementById('welcome-message');
if (welcomeMessage) {
    welcomeMessage.textContent = `Bem-vindo, ${session.nome}!`;
}