import PagamentosRepository from "/js/storage/entities/pagamentos-repository.js";
import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";
import sessionService from "/js/storage/session-service.js";

let pagamentos = [];
let sessao;

document.addEventListener("DOMContentLoaded", () => {
    sessionService.inscrever(_sessao => {
        sessao = _sessao;
        if (!sessao || !sessao.grupoId) return;

        const pagamentosRepository = new PagamentosRepository(sessao.grupoId);

        pagamentos = pagamentosRepository.listar();

        atualizarTela();
    });
});


function salvarNoArmazenamento() {
    localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(pagamentos));
}


function formatarMoeda(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caractere => {
        const mapa = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };
        return mapa[caractere];
    });
}

function atualizarTabela() {
    const tabela = document.getElementById("lista-pagamentos");
    tabela.innerHTML = "";

    if (pagamentos.length === 0) {
        tabela.innerHTML = `
            <tr>
                <td colspan="7">Nenhum pagamento cadastrado.</td>
            </tr>
        `;
        return;
    }

    const participantesRepository = new ParticipantesRepository(sessao.grupoId);
    const todosParticipantes = participantesRepository.listar();

    pagamentos.forEach((pagamento, indice) => {
        const linha = document.createElement("tr");
        const statusRealizado =
            String(pagamento.status).toLowerCase() === "realizado";

        const pagador = todosParticipantes.find(e => e.id === pagamento.pagador);
        const recebedor = todosParticipantes.find(e => e.id === pagamento.recebedor);
        

        linha.innerHTML = `
            <td>${escaparHTML(pagador.nome)}</td>
            <td>${escaparHTML(recebedor.nome)}</td>
            <td>${formatarMoeda(pagamento.valor)}</td>
            <td>
                <label class="status">
                    <i class="fa ${statusRealizado ? "fa-square-check" : "fa-clock"}"></i>
                    ${escaparHTML(pagamento.status)}
                </label>
            </td>
            <td>${escaparHTML(pagamento.observacoes)}</td>
            <td>${escaparHTML(new Date(pagamento.data).toLocaleDateString())}</td>
            <td>
                <button type="button" class="small"
                    data-acao="editar" data-indice="${indice}">
                    Editar
                </button>
                <button type="button" class="small accent"
                    data-acao="excluir" data-indice="${indice}">
                    Excluir
                </button>
            </td>
        `;

        tabela.appendChild(linha);
    });
}


function atualizarResumo() {
    const total = pagamentos.reduce(
        (soma, pagamento) => soma + Number(pagamento.valor || 0), 0
    );

    const pagos = pagamentos.filter(
        pagamento => String(pagamento.status).toLowerCase() === "realizado"
    ).length;

    const pendentes = pagamentos.filter(
        pagamento => String(pagamento.status).toLowerCase() === "pendente"
    ).length;

    document.getElementById("totalPagamentos").textContent = formatarMoeda(total);
    document.getElementById("totalPagos").textContent = pagos;
    document.getElementById("totalPendentes").textContent = pendentes;
}

function atualizarTela() {
    atualizarTabela();
    atualizarResumo();
}


function editarPagamento(indice) {
    const pagamento = pagamentos[indice];
    if (!pagamento) return;

    const pagador = prompt("Nome do pagador:", pagamento.pagador);
    if (pagador === null) return;

    const recebedor = prompt("Nome do recebedor:", pagamento.recebedor);
    if (recebedor === null) return;

    const valorTexto = prompt(
        "Valor do pagamento (ex.: 250,00):",
        Number(pagamento.valor).toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })
    );
    if (valorTexto === null) return;

    const valor = Number(
        valorTexto.trim().replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "")
    );

    if (!pagador.trim() || !recebedor.trim() ||
        !valorTexto.trim() || !Number.isFinite(valor) || valor < 0) {
        alert("Preencha pagador, recebedor e um valor válido.");
        return;
    }

    const status = prompt(
        "Digite Realizado ou Pendente:",
        pagamento.status
    );
    if (status === null) return;

    const statusNormalizado = status.trim().toLowerCase();
    if (!["realizado", "pendente"].includes(statusNormalizado)) {
        alert("O status deve ser Realizado ou Pendente.");
        return;
    }

    const observacoes = prompt("Observações:", pagamento.observacoes);
    if (observacoes === null) return;

    const data = prompt("Data do pagamento (DD/MM/AAAA):", pagamento.data);
    if (data === null) return;

    pagamentos[indice] = {
        pagador: pagador.trim(),
        recebedor: recebedor.trim(),
        valor: valor,
        status: statusNormalizado === "realizado" ? "Realizado" : "Pendente",
        observacoes: observacoes.trim(),
        data: data.trim()
    };

    salvarNoArmazenamento();
    atualizarTela();
    mostrarMensagem("Pagamento atualizado e salvo com sucesso!");
}

function excluirPagamento(indice) {
    if (!pagamentos[indice]) return;

    const confirmar = confirm(
        `Deseja realmente excluir o pagamento de ${pagamentos[indice].pagador} para ${pagamentos[indice].recebedor}?`
    );

    if (!confirmar) return;

    pagamentos.splice(indice, 1);
    salvarNoArmazenamento();
    atualizarTela();
    mostrarMensagem("Pagamento excluído com sucesso!");
}

document.addEventListener("click", function (evento) {
    const botao = evento.target.closest("button[data-acao]");
    if (!botao) return;

    const indice = Number(botao.dataset.indice);

    if (botao.dataset.acao === "editar") {
        editarPagamento(indice);
    } else if (botao.dataset.acao === "excluir") {
        excluirPagamento(indice);
    }
});

function salvarPagamentos() {
    salvarNoArmazenamento();
    mostrarMensagem("Alterações salvas no navegador com sucesso!");
}

function mostrarMensagem(mensagem) {
    const elemento = document.getElementById("mensagemSalvamento");

    if (elemento) {
        elemento.textContent = mensagem;
    } else {
        alert(mensagem);
    }
}
