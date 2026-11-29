//@ts-check

import DespesasRepository from "/js/storage/entities/despesas-repository.js";
import PagamentosRepository from "/js/storage/entities/pagamentos-repository.js";
import ParticipantesRepository from "/js/storage/entities/participantes-repository.js";
import sessionService from "/js/storage/session-service.js";

const participantesRepository = new ParticipantesRepository();

sessionService.inscrever(sessao => {
    if (!sessao || !sessao.grupoId) return;

    const despesasRepository = new DespesasRepository(sessao.grupoId);
    const pagamentosRepository = new PagamentosRepository(sessao.grupoId);

    const participantes = participantesRepository.listarPorGrupoId(sessao.grupoId);
    const participante = participantes.find(p => p.usuario === sessao.userId);
    const outrosParticipantes = participantes.filter(p => p !== participante);

    const saldosNaoFechados = new Map(outrosParticipantes.map(p => [p.id, 0]));
    despesasRepository.listarNaoFechados().forEach(despesa => {
        if (despesa.pagador === participante.id) {
            despesa.rateios.forEach(rateio => {
                if (rateio.participante === participante.id) return;
                saldosNaoFechados.set(rateio.participante, (saldosNaoFechados.get(rateio.participante) || 0) + rateio.valorDevido);
            });
        } else {
            const meuRateio = despesa.rateios.find(r => r.participante === participante.id);
            if (meuRateio)
                saldosNaoFechados.set(despesa.pagador, (saldosNaoFechados.get(despesa.pagador) || 0) - meuRateio.valorDevido);
        }
    });

    pagamentosRepository.listarNaoFechados().forEach(pagamento => {
        if (pagamento.pagador === participante.id)
            saldosNaoFechados.set(pagamento.recebedor, (saldosNaoFechados.get(pagamento.recebedor) || 0) + pagamento.valor);
    });
});