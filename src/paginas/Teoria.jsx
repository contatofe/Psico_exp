import { useEffect, useRef, useState } from 'react';
import { autorPorId, disciplinas } from '../lib/dados';
import { useTitulo } from '../lib/rota';
import { ChipAutor, EtiquetaDisciplina } from '../componentes/Autor';
import { Icone, caminhoOrelha, caminhoOrelhaContorno } from '../componentes/Interface';
import { normalizar } from '../componentes/Busca';

export function Teorias() {
  useTitulo('Teorias');
  const [q, setQ] = useState('');
  const [pastaId, setPastaId] = useState('');
  const [abaPorPasta, setAbaPorPasta] = useState({});
  const trilhoRef = useRef(null);

  const termo = normalizar(q);
  const pastas = [...disciplinas]
    .sort((a, b) => a.coluna - b.coluna || a.linha - b.linha)
    .map(d => ({
      disciplina: d,
      teorias: d.teorias
        .filter(t => !termo || normalizar(`${t.nome} ${t.autor} ${t.ano} ${t.disciplina}`).includes(termo))
        .sort((a, b) => parseInt(a.ano) - parseInt(b.ano)),
    }))
    .filter(p => p.teorias.length > 0);

  const idxPastaEnc = pastas.findIndex(p => p.disciplina.id === pastaId);
  const idxPasta = idxPastaEnc >= 0 ? idxPastaEnc : 0;
  const pastaAtual = pastas[idxPasta];
  const discAtual = pastaAtual?.disciplina;
  const teoriasDaPasta = pastaAtual?.teorias || [];

  const teoriaSalva = discAtual ? abaPorPasta[discAtual.id] : '';
  const idxTeoriaEnc = teoriasDaPasta.findIndex(t => t.id === teoriaSalva);
  const idxTeoria = idxTeoriaEnc >= 0 ? idxTeoriaEnc : 0;
  const atual = teoriasDaPasta[idxTeoria];

  useEffect(() => {
    const el = trilhoRef.current?.querySelector('[aria-selected="true"]');
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [atual?.id, discAtual?.id]);

  const irParaPasta = novoIdx => {
    const alvo = pastas[(novoIdx + pastas.length) % pastas.length];
    if (alvo) setPastaId(alvo.disciplina.id);
  };

  const selecionarTeoria = id => {
    if (discAtual) setAbaPorPasta(prev => ({ ...prev, [discAtual.id]: id }));
  };

  const teclasAba = e => {
    if (!teoriasDaPasta.length) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); selecionarTeoria(teoriasDaPasta[(idxTeoria + 1) % teoriasDaPasta.length].id); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); selecionarTeoria(teoriasDaPasta[(idxTeoria - 1 + teoriasDaPasta.length) % teoriasDaPasta.length].id); }
    else if (e.key === 'Home') { e.preventDefault(); selecionarTeoria(teoriasDaPasta[0].id); }
    else if (e.key === 'End') { e.preventDefault(); selecionarTeoria(teoriasDaPasta.at(-1).id); }
  };

  const pastaAnterior = pastas.length > 1 ? pastas[(idxPasta - 1 + pastas.length) % pastas.length].disciplina : null;
  const proximaPasta = pastas.length > 1 ? pastas[(idxPasta + 1) % pastas.length].disciplina : null;

  return (
    <article className="pagina pagina-indice teorias-pagina" aria-label="Teorias">
      <div className="filtros">
        <div className="campo campo-busca">
          <div>
            <Icone nome="busca" />
            <input type="search" aria-label="Teoria, autor ou ano" placeholder="Encontrar uma teoria" value={q} onChange={e => setQ(e.target.value)} />
          </div>
        </div>
        <div className="campo">
          <select aria-label="Pasta da disciplina" value={discAtual?.id || ''} onChange={e => setPastaId(e.target.value)} disabled={!pastas.length}>
            {pastas.map(p => <option key={p.disciplina.id} value={p.disciplina.id}>{p.disciplina.endereco} · {p.disciplina.nome} ({p.teorias.length})</option>)}
          </select>
        </div>
        {q && <button type="button" className="botao-texto" onClick={() => setQ('')}>Limpar</button>}
      </div>

      {atual ? (
        <section className={`fichario col-${discAtual.coluna}`} aria-label={`Pasta de teorias de ${discAtual.nome}`}>
          <div className="fichario-pasta-barra">
            <div className="fichario-pasta-titulo">
              <EtiquetaDisciplina d={discAtual} />
              <span className="fichario-pasta-qtd">{teoriasDaPasta.length} {teoriasDaPasta.length === 1 ? 'teoria' : 'teorias'}</span>
            </div>
            <div className="fichario-nav" role="group" aria-label="Trocar pasta de disciplina">
              <span className="fichario-contagem">pasta {String(idxPasta + 1).padStart(2, '0')} / {String(pastas.length).padStart(2, '0')}</span>
              <button type="button" onClick={() => irParaPasta(idxPasta - 1)} disabled={pastas.length <= 1}
                title={pastaAnterior ? `Pasta anterior: ${pastaAnterior.nome}` : undefined}
                aria-label={pastaAnterior ? `Pasta anterior: ${pastaAnterior.nome}` : 'Pasta anterior'}><Icone nome="voltar" /></button>
              <button type="button" onClick={() => irParaPasta(idxPasta + 1)} disabled={pastas.length <= 1}
                title={proximaPasta ? `Próxima pasta: ${proximaPasta.nome}` : undefined}
                aria-label={proximaPasta ? `Próxima pasta: ${proximaPasta.nome}` : 'Próxima pasta'}><Icone /></button>
            </div>
          </div>

          <div className="fichario-topo">
            <div ref={trilhoRef} className="fichario-abas" role="tablist" aria-label={`Anos de ${discAtual.nome}`} onKeyDown={teclasAba}>
              {teoriasDaPasta.map((t, i) => {
                const selecionada = t.id === atual.id;
                const w = 90, h = 30, r = 8, pad = r + 2, extraAbaixo = r + 2;
                const svgW = w + pad * 2, svgH = h + extraAbaixo;
                const ativa = selecionada ? caminhoOrelhaContorno(w, h, r, i === 0) : null;
                return (
                  <button key={t.id} type="button" role="tab" id={`aba-${t.id}`} aria-selected={selecionada}
                    aria-controls="fichario-painel" title={`${t.ano} · ${t.nome}`}
                    className="fichario-aba"
                    style={{ zIndex: selecionada ? 30 : 12 - Math.abs(i - idxTeoria) }}
                    onClick={() => selecionarTeoria(t.id)}>
                    <svg className="fichario-aba-svg" width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`}
                      style={{ left: -pad, top: 0 }} aria-hidden="true">
                      {ativa ? (
                        <>
                          <path className="aba-fundo" d={ativa.fundo} />
                          <path className="aba-contorno" d={ativa.contorno} />
                        </>
                      ) : (
                        <path className="aba-fundo" d={caminhoOrelha(w, h, r, false, false)} />
                      )}
                    </svg>
                    <span className="fichario-aba-rotulo">{t.ano}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={'fichario-pilha' + (pastas.length > 1 ? ' com-pilha' : '') + (idxTeoria === 0 ? ' primeira-ativa' : '')}>
            <div id="fichario-painel" role="tabpanel" aria-labelledby={`aba-${atual.id}`} className="fichario-cartao">
              <header className="fichario-cabeca">
                <div className="fichario-cabeca-info">
                  <h2>{atual.nome}</h2>
                  <p className="fichario-autor">{atual.autor} · <span className="fichario-ano">{atual.ano}</span></p>
                </div>
                {atual.formula && (
                  <div className="fichario-formula" aria-label={`Fórmula: ${atual.formula}`}>{atual.formula}</div>
                )}
              </header>

              <div className="fichario-texto">
                {atual.descricao.map((p, k) => <p key={k}>{p}</p>)}
              </div>

              {atual.autores.length > 0 && (
                <footer className="fichario-rodape">
                  <div className="chips">
                    {atual.autores.map(id => autorPorId[id] && <ChipAutor key={id} autor={autorPorId[id]} />)}
                  </div>
                </footer>
              )}
            </div>
          </div>
        </section>
      ) : (
        <p className="vazio">Nenhuma teoria encontrada. Tente outro termo.</p>
      )}
    </article>
  );
}
