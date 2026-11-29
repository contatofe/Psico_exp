import { useEffect, useRef, useState } from 'react';
import { autores, colunas, disciplinaPorNome, disciplinas, teoriasDe } from '../lib/dados';
import { link, useTitulo } from '../lib/rota';
import { Retrato } from '../componentes/Autor';
import { normalizar } from '../componentes/Busca';
import { Icone, caminhoOrelha, caminhoOrelhaContorno } from '../componentes/Interface';

const ORDENS = {
  cronologica: (a, b) => a.nasc - b.nasc,
  alfabetica: (a, b) => a.nome.localeCompare(b.nome, 'pt'),
};

const LARGURAS_NIVEL = [188, 146, 142, 122];

const ABAS_NIVEL = colunas.map((c, i) => ({
  id: String(i),
  rotulo: `${c.letra} · ${c.nome.split(' ')[0].replace(/\/$/, '')}`,
  nome: `${c.letra} · ${c.nome}`,
  col: i,
  w: LARGURAS_NIVEL[i] || 152,
}));

const TODAS_DISCIPLINAS = [...disciplinas]
  .filter(d => d.autores.length)
  .sort((a, b) => a.coluna - b.coluna || a.linha - b.linha);

function FicharioAutores({ lista, selecionado, onSelecionar, disciplina }) {
  const indice = Math.max(0, lista.findIndex(a => a.id === selecionado));
  const autor = lista[indice];
  const area = disciplina || disciplinaPorNome[autor.disciplinas[0]];
  const teorias = teoriasDe(autor.id);
  const teoria = teorias.find(t => t.disciplina === area.nome) || teorias[0];
  const indiceRef = useRef(null);
  const ativoRef = useRef(null);

  useEffect(() => {
    const painel = indiceRef.current;
    const aba = ativoRef.current;
    if (!painel || !aba) return;
    const janela = painel.getBoundingClientRect();
    const ficha = aba.getBoundingClientRect();
    const margem = 6;
    painel.scrollTop += Math.min(0, ficha.top - janela.top - margem) + Math.max(0, ficha.bottom - janela.bottom + margem);
    painel.scrollLeft += Math.min(0, ficha.left - janela.left - margem) + Math.max(0, ficha.right - janela.right + margem);
  }, [autor.id, indice, disciplina, lista.length]);

  return (
    <div className="consulta-autores">
      <section className="consulta-indice" aria-label="Índice de autores">
        <ol className="consulta-pastas" ref={indiceRef}>
          {lista.map(a => (
            <li key={a.id}>
              <button type="button" className="consulta-pasta" aria-pressed={a === autor}
                ref={a === autor ? ativoRef : null} onClick={() => onSelecionar(a.id)}>
                <svg viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M.5 64V9Q.5 .5 9 .5H188Q192 .5 195 3L205 11.5Q208 14 212 14H292Q299.5 14 299.5 21V64Z" vectorEffect="non-scaling-stroke" />
                </svg>
                <span>{a.nome}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <div className={`consulta-folhas col-${area.coluna}`}>
        <article className="consulta-ficha" aria-labelledby="consulta-nome">
          <div className="consulta-corpo" key={autor.id}>
            <div className="consulta-texto">
              <a className="consulta-disciplina" href={link('disciplina', area.id)}>
                <b>{area.endereco}</b><span>{area.nome}</span>
              </a>
              <h2 id="consulta-nome">{autor.nome}</h2>
              <p className="ficha-periodo">{autor.periodo}</p>
              {teoria
                ? <a className="consulta-contribuicao" href={link('teorias')}>{teoria.nome}</a>
                : autor.resumo && <p className="consulta-contribuicao">{autor.resumo}</p>}
            </div>
            <Retrato className="consulta-retrato" autor={autor} mini={!autor.foto} />
          </div>
          <footer className="consulta-rodape">
            <a className="consulta-abrir" href={link('autor', autor.id)}>
              Abrir ficha completa <Icone />
            </a>
            <div className="fichario-nav" role="group" aria-label="Folhear autores">
              <span className="fichario-contagem" aria-live="polite">
                <span className="visualmente-oculto">{autor.nome}, </span>{indice + 1} / {lista.length}
              </span>
              <button type="button" aria-label="Autor anterior" disabled={indice === 0}
                onClick={() => onSelecionar(lista[indice - 1].id)}><Icone nome="voltar" /></button>
              <button type="button" aria-label="Próximo autor" disabled={indice === lista.length - 1}
                onClick={() => onSelecionar(lista[indice + 1].id)}><Icone /></button>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}

export default function Autores() {
  useTitulo('Autores');
  const [q, setQ] = useState('');
  const [nivel, setNivel] = useState('0');
  const [disc, setDisc] = useState('');
  const [ordem, setOrdem] = useState('cronologica');
  const [selecionado, setSelecionado] = useState('');

  const termo = normalizar(q);
  const disciplina = disciplinaPorNome[disc];

  const lista = autores
    .filter(a => {
      if (disc) {
        if (!a.disciplinas.includes(disc)) return false;
      } else {
        const colPrincipal = String(disciplinaPorNome[a.disciplinas[0]].coluna);
        if (colPrincipal !== nivel) return false;
      }
      if (termo && !normalizar(`${a.nome} ${a.disciplinas.join(' ')} ${a.periodo}`).includes(termo)) return false;
      return true;
    })
    .sort(ORDENS[ordem]);

  const trocarNivel = novoNivel => {
    setNivel(novoNivel);
    setSelecionado('');
    if (disc && String(disciplinaPorNome[disc]?.coluna) !== novoNivel) {
      setDisc('');
    }
  };

  const trocarDisciplina = novaDisc => {
    setDisc(novaDisc);
    setSelecionado('');
    if (novaDisc && disciplinaPorNome[novaDisc]) {
      setNivel(String(disciplinaPorNome[novaDisc].coluna));
    }
  };

  const limpar = () => { setQ(''); setDisc(''); setSelecionado(''); };
  const indiceNivelAtivo = Math.max(0, ABAS_NIVEL.findIndex(a => a.id === nivel));
  const hAba = 30, rAba = 8, padAba = rAba + 2, extraAbaixo = rAba + 2;

  return (
    <article className="pagina pagina-indice autores-pagina" aria-label="Autores">
      <div className="filtros">
        <div className="campo campo-busca">
          <div>
            <Icone nome="busca" />
            <input type="search" aria-label="Encontrar um autor" placeholder="Encontrar um autor" value={q} onChange={e => setQ(e.target.value)} />
          </div>
        </div>
        <div className="campo">
          <select aria-label="Disciplina" value={disc} onChange={e => trocarDisciplina(e.target.value)}>
            <option value="">Todas as disciplinas</option>
            {TODAS_DISCIPLINAS.map(d => <option key={d.id} value={d.nome}>{d.endereco} · {d.nome} ({d.autores.length})</option>)}
          </select>
        </div>
        <div className="campo campo-ordem">
          <select aria-label="Ordenar por" value={ordem} onChange={e => setOrdem(e.target.value)}>
            <option value="cronologica">Nascimento</option>
            <option value="alfabetica">Nome, A–Z</option>
          </select>
        </div>
        {(q || disc) && <button type="button" className="botao-texto" onClick={limpar}>Limpar</button>}
      </div>

      <section className={`gaveta col-${nivel}`} aria-label="Gaveta de autores por nível">
        <div className="gaveta-topo">
          <div className="gaveta-abas" role="tablist" aria-label="Filtrar por nível">
            {ABAS_NIVEL.map((aba, i) => {
              const selecionada = aba.id === nivel;
              const svgW = aba.w + padAba * 2, svgH = hAba + extraAbaixo;
              const ativa = selecionada ? caminhoOrelhaContorno(aba.w, hAba, rAba, i === 0) : null;
              return (
                <button key={aba.id} type="button" role="tab" aria-selected={selecionada}
                  title={aba.nome} aria-label={aba.nome}
                  className={`gaveta-aba col-${aba.col}`}
                  style={{ '--largura-aba': `${aba.w}px`, zIndex: selecionada ? 30 : 12 - Math.abs(i - indiceNivelAtivo) }}
                  onClick={() => trocarNivel(aba.id)}>
                  <svg className="fichario-aba-svg" width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} preserveAspectRatio="none"
                    style={{ left: -padAba, top: 0 }} aria-hidden="true">
                    {ativa ? (
                      <>
                        <path className="aba-fundo" d={ativa.fundo} />
                        <path className="aba-contorno" d={ativa.contorno} />
                      </>
                    ) : (
                      <path className="aba-fundo" d={caminhoOrelha(aba.w, hAba, rAba, false, false)} />
                    )}
                  </svg>
                  <span className="gaveta-aba-rotulo">
                    <span className="gaveta-aba-nome">{aba.rotulo}</span>
                    <span className="gaveta-aba-letra" aria-hidden="true">{colunas[i].letra}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={'gaveta-pilha com-pilha' + (indiceNivelAtivo === 0 ? ' primeira-ativa' : '')}>
          <div className="gaveta-caixa">
            {lista.length ? (
              <FicharioAutores lista={lista} selecionado={selecionado} onSelecionar={setSelecionado}
                disciplina={disciplina} />
            ) : (
              <div className="gaveta-vazio">
                <p>Nenhum autor encontrado com esses filtros.</p>
                <button type="button" className="controle" onClick={limpar}>Limpar filtros</button>
              </div>
            )}
          </div>
        </div>
      </section>
    </article>
  );
}
