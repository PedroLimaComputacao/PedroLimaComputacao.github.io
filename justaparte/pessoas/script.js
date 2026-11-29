//@ts-check

import sessionService from "/js/storage/session-service.js";
import GruposRepository from "/js/storage/entities/grupos-repository.js";
import ParticipantesRepository, { STATUS_CONVITE } from "/js/storage/entities/participantes-repository.js";
import UsuariosRepository from "/js/storage/entities/usuarios-repository.js";
import util, { assert } from "/js/util.js";
import { SiteLayout } from "/components/site-layout/index.js";

const gruposRepository = new GruposRepository();
const participantesRepository = new ParticipantesRepository();
const usuariosRepository = new UsuariosRepository();

sessionService.inscrever(sessao => {
    if (!sessao || !sessao.grupoId) return;

    const groupId = sessao.grupoId;

    const grupo = util.assertNonNull(gruposRepository.buscarPorId(groupId));

    const isAdmin = sessao.userId === grupo.admin;

    const siteLayout = document.querySelector('site-layout');
    assert(siteLayout instanceof SiteLayout);

    siteLayout.setAttribute('pagename', "Membros do grupo " + grupo.nome);

    const participantes = participantesRepository.listarPorGrupoId(grupo.id);

    const corpoDaTabela = util.assertNonNull(document.getElementById("lista-pessoas"));
    corpoDaTabela.innerHTML = "";

    const linhas = participantes.map(participante => {
        const row = document.createElement("tr");
        row.innerHTML = /*html*/`
            <tr>
                <td class="nome-cell"></td>
                <td class="email-cell"></td>
                <td class="status-cell"></td>
                <td class="acoes-cell"></td>
            </tr>
        `;

        // false ou usuario
        const usuario = participante.usuario && usuariosRepository.buscarPorId(participante.usuario);

        const nomeCell = util.assertNonNull(row.querySelector(".nome-cell"));
        nomeCell.textContent = participante.nome;
        if (usuario?.id === sessao.userId) {
            nomeCell.textContent += " (Você)";
            row.style.fontWeight = "bold";
        }
        const emailCell = util.assertNonNull(row.querySelector(".email-cell"));
        emailCell.textContent = usuario?.email || participante.convite?.email || "";
        const statusCell = util.assertNonNull(row.querySelector(".status-cell"));
        const status = usuario
            ? (grupo.admin === usuario.id ? "Admin" : "Membro")
            : participante.convite.status === "PENDENTE"
                ? "Convite enviado"
                : participante.convite.status === "RECUSADO"
                    ? "Convite recusado"
                    : "Virtual";
        statusCell.textContent = status;
        const acoesCell = util.assertNonNull(row.querySelector(".acoes-cell"));
        if (isAdmin) {
            let actionButton = document.createElement("button");
            switch (status) {
                case "Membro":
                    actionButton.innerText = "Tornar Admin";
                    actionButton.onclick = () => {
                        if (confirm(`Tem certeza que deseja promover ${participante.nome} para administrador? Cada grupo só pode ter um administrador, então você será destituído.`)) {
                            gruposRepository.atualizar(grupo.id, { admin: participante.usuario });
                            alert(`Você não é mais administrador do grupo ${grupo.nome}`);
                            window.location.reload();
                        }
                    }
                    break;
                case "Convite enviado":
                    actionButton.innerText = "Cancelar convite";
                    actionButton.onclick = () => {
                        if (confirm(`Tem certeza que deseja cancelar o convite para ${participante.nome}?`)) {
                            participantesRepository.atualizar(participante.id, { convite: undefined });
                            alert(`Convite cancelado para ${participante.nome}`);
                            window.location.reload();
                        }
                    }
                    break;
                case "Convite recusado":
                    actionButton.innerText = "Reenviar convite";
                    actionButton.onclick = () => {
                        const email = prompt("Confirme o e-mail para o envio do convite:", participante.convite.email);
                        if (email) {
                            if (!util.isValidEmail(email)) {
                                alert("E-mail inválido.");
                                return;
                            }
                            const convite = {
                                ...participante.convite,
                                email,
                                status: STATUS_CONVITE.PENDENTE,
                                usuarioConvidou: sessao.userId
                            };
                            participantesRepository.atualizar(participante.id, { convite });
                            alert(`Convite reenviado para ${participante.nome}`);
                            window.location.reload();
                        }
                    }
                    break;
                case "Virtual":
                    actionButton.innerText = "Convidar usuário";
                    actionButton.onclick = () => {
                        const email = prompt("Digite o e-mail do usuário a ser convidado:");
                        if (email) {
                            if (!util.isValidEmail(email)) {
                                alert("E-mail inválido.");
                                return;
                            }
                            const convite = {
                                email,
                                status: STATUS_CONVITE.PENDENTE,
                                usuarioConvidou: sessao.userId
                            };
                            participantesRepository.atualizar(participante.id, { convite });
                            alert(`Convite enviado para ${participante.nome}`);
                            window.location.reload();
                        }
                    }
                    break;
                case "Admin":
                    actionButton = null;
                    break;
            }
            if (actionButton) {
                acoesCell.appendChild(actionButton);
            }
        }

        return { status, row, participante };
    }).sort((a, b) => {
        if (a.status === "Admin" && b.status !== "Admin") return -1;
        if (a.status !== "Admin" && b.status === "Admin") return 1;
        if (a.participante.usuario === sessao.userId) return -1;
        if (b.participante.usuario === sessao.userId) return 1;
        return a.participante.nome.localeCompare(b.participante.nome);
    }).map(l => l.row);
    corpoDaTabela.append(...linhas);

    const btnAddParticipante = document.getElementById("btn-add-participante");
    assert(btnAddParticipante instanceof HTMLButtonElement);

    document.querySelectorAll(".is-admin").forEach(el => el.classList.toggle("hidden", !isAdmin));

    const formElement = util.assertNonNull(document.getElementById("adicionar-pessoa-form"));

    document.querySelectorAll(".acoes-header, .acoes-cell").forEach(el => {
        el.classList.toggle("hidden", !isAdmin);
    });
    if (isAdmin) {
        const validateForm = () => {
            assert(formElement instanceof HTMLFormElement);
            const formData = new FormData(formElement);
            const nome = formData.get("nome")?.toString();
            const email = formData.get("email")?.toString();

            const validEmail = Boolean(email && util.isValidEmail(email));
            const validForm = Boolean((nome || email) && (!email || validEmail));
            return { validForm, validEmail, nome, email };
        }

        formElement.addEventListener("input", () => {
            const { validForm, validEmail, email } = validateForm();
            btnAddParticipante.disabled = !validForm;

            if (!email) {
                btnAddParticipante.innerHTML = /*html*/`Adicionar Participante <i class="fa fa-user-plus"></i>`;
            } else if (validEmail) {
                btnAddParticipante.innerHTML = /*html*/`Convidar Participante <i class="fa fa-paper-plane"></i>`;
            }
        });

        btnAddParticipante.onclick = () => {
            let { validForm, nome, email } = validateForm();
            if (!validForm) return;

            const usuario = email && usuariosRepository.buscarPorEmail(email) || undefined;

            if (email) {
                const participantes = participantesRepository.listarPorGrupoId(grupo.id);
                if (participantes.some(participante => {
                    if (!participante.usuario) return false;
                    const usuarioDoParticipante = usuariosRepository.buscarPorId(participante.usuario);
                    return usuarioDoParticipante?.email === email;
                })) {
                    alert("Um usuário com este e-mail já participa deste grupo.");
                    return;
                }
                if (participantes.some(participante => participante.convite && participante.convite.email === email && participante.convite.status === STATUS_CONVITE.PENDENTE)) {
                    alert("Este usuario já foi convidado para o grupo.");
                    return;
                }
            }

            if (!nome) {
                nome = usuario ? `${usuario.nome} ${usuario.sobrenome}` : email;
            }

            participantesRepository.criar({
                grupo: grupo.id,
                nome: nome,
                convite: email ? { email, status: "PENDENTE", usuarioConvidou: sessao.userId } : null,
            });

            window.location.reload();
        }
    }
});
