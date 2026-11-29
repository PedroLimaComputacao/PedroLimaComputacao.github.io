
import PagamentosRepository, {
    STATUS_PAGAMENTO,
    CRIACAO
} from "/js/storage/entities/pagamentos-repository.js";

import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";

import sessionService from "/js/storage/session-service.js";


/* =====================================
   VARIÁVEIS DO SISTEMA
===================================== */

let pagamentosRepository;
let participantes = [];
let sessao;

const formulario = document.getElementById("pagamentoForm");

const campoPagador = document.getElementById("pagador");
const campoRecebedor = document.getElementById("recebedor");

const campoDescricao = document.getElementById("descricao");
const campoValor = document.getElementById("valor");
const campoData = document.getElementById("data");
const campoObservacoes = document.getElementById("observacoes");

const botaoSalvar = document.getElementById("btnSalvar");


/* =====================================
   PREENCHER DATA ATUAL
===================================== */

function preencherDataAtual() {

    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");

    campoData.value = `${ano}-${mes}-${dia}`;

}


/* =====================================
   CARREGAR PARTICIPANTES DO GRUPO
===================================== */

function carregarParticipantes() {

    const participantesRepository = new ParticipantesRepository();

    participantes = participantesRepository.listarPorGrupoId(
        sessao.grupoId
    );

    campoPagador.innerHTML = `
        <option value="">Selecione o pagador</option>
    `;

    campoRecebedor.innerHTML = `
        <option value="">Selecione o recebedor</option>
    `;

    participantes.forEach(participante => {

        const opcaoPagador = document.createElement("option");

        opcaoPagador.value = participante.id;
        opcaoPagador.textContent = participante.nome;

        campoPagador.appendChild(opcaoPagador);


        const opcaoRecebedor = document.createElement("option");

        opcaoRecebedor.value = participante.id;
        opcaoRecebedor.textContent = participante.nome;

        campoRecebedor.appendChild(opcaoRecebedor);

    });

}


/* =====================================
   VALIDAR PREENCHIMENTO
===================================== */

function validarFormulario() {

    const pagadorId = campoPagador.value;
    const recebedorId = campoRecebedor.value;

    const descricao = campoDescricao.value.trim();

    const valor = Number(campoValor.value);

    const data = campoData.value;

    const pagadorExiste = participantes.some(
        participante => participante.id === pagadorId
    );

    const recebedorExiste = participantes.some(
        participante => participante.id === recebedorId
    );

    const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(data) &&
        !Number.isNaN(Date.parse(data + "T00:00:00")) &&
        new Date(data + "T00:00:00").toISOString().slice(0, 10) === data;

    if (
        !pagadorExiste ||
        !recebedorExiste ||
        pagadorId === recebedorId ||
        descricao === "" ||
        !Number.isFinite(valor) ||
        valor <= 0 ||
        !dataValida
    ) {

        alert("Verifique o preenchimento do formulario.");

        return false;

    }

    return true;

}


/* =====================================
   CADASTRAR PAGAMENTO
===================================== */

function cadastrarPagamento(evento) {

    evento.preventDefault();

    if (!sessao || !pagamentosRepository) {

        alert("Não foi possível identificar o grupo atual.");

        return;

    }

    if (!validarFormulario()) {
        return;
    }


    const pagamento = {

        grupo: sessao.grupoId,

        pagador: campoPagador.value,

        recebedor: campoRecebedor.value,

        descricao: campoDescricao.value.trim(),

        valor: Number(campoValor.value),

        status: STATUS_PAGAMENTO.PENDENTE,

        observacao: campoObservacoes.value.trim(),

        data: campoData.value,

        fechamento: null,

        criacao: CRIACAO.MANUAL

    };


    try {

        pagamentosRepository.criar(pagamento);

        alert("Pagamento cadastrado com sucesso!");

        formulario.reset();

        preencherDataAtual();

    } catch (erro) {

        console.error("Erro ao cadastrar pagamento:", erro);

        alert("Não foi possível salvar o pagamento.");

    }

}


/* =====================================
   INICIALIZAÇÃO DA TELA
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    preencherDataAtual();

    botaoSalvar.disabled = true;

    formulario.addEventListener("submit", cadastrarPagamento);


    sessionService.inscrever(_sessao => {

        sessao = _sessao;

        if (!sessao || !sessao.grupoId) {

            botaoSalvar.disabled = true;

            return;

        }

        try {

            pagamentosRepository = new PagamentosRepository(
                sessao.grupoId
            );

            carregarParticipantes();

            botaoSalvar.disabled = participantes.length === 0;

            if (participantes.length === 0) {

                alert("Não existem participantes cadastrados neste grupo.");

            }

        } catch (erro) {

            console.error("Erro ao carregar dados:", erro);

            botaoSalvar.disabled = true;

            alert("Não foi possível carregar os dados do grupo.");

        }

    });

});
