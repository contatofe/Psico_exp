import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ANO_ATUAL, autores, disciplinaPorNome } from '../lib/dados';
import { link, useTitulo } from '../lib/rota';
import { normalizar } from '../componentes/Busca';
import { Icone } from '../componentes/Interface';

const INICIO = Math.floor(Math.min(...autores.map(a => a.nasc)) / 20) * 20;
const AUTORES_CRONO = autores.map(autor => ({ autor, disciplina: disciplinaPorNome[autor.disciplinas[0]] }));
const DISCIPLINAS = [...new Set(AUTORES_CRONO.map(({ disciplina }) => disciplina))];
const AUTORES_BUSCA = [...AUTORES_CRONO].sort((a, b) => a.autor.nome.localeCompare(b.autor.nome, 'pt'));
const anosDaObra = obra => Number.parseInt(obra.ano, 10);

export default function Cronologia() {
  useTitulo('Cronologia');
  const [fator, setFator] = useState(1);
  const [larguraVisivel, setLarguraVisivel] = useState(1200);
  const [filtro, setFiltro] = useState('');
  const [busca, setBusca] = useState('');
  const [semResultado, setSemResultado] = useState(false);
  const [selecionado, setSelecionado] = useState('');
  const [hover, setHover] = useState('');
  const [detalhe, setDetalhe] = useState(null);
  const moldura = useRef(null);
  const ancora = useRef(null);
  const revelarDepois = useRef('');
  const largura = larguraVisivel * fator;
  const px = (largura - 1) / (ANO_ATUAL - INICIO);
  const xDe = ano => (ano - INICIO) * px;
  const passo = 20 * Math.max(1, Math.ceil(56 / (20 * px)));
  const marcas = Array.from({ length: Math.ceil((ANO_ATUAL - INICIO) / passo) }, (_, i) => INICIO + i * passo);
  const visiveis = filtro ? AUTORES_CRONO.filter(({ disciplina }) => disciplina.id === filtro) : AUTORES_CRONO;

  useLayoutEffect(() => {
    const area = moldura.current;
    const ajustar = () => {
      if (area.clientWidth) setLarguraVisivel(area.clientWidth);
    };
    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(area);
    return () => observador.disconnect();
  }, []);

  function zoom(proximo, clienteX) {
    const novo = Math.min(6, Math.max(1, proximo));
    if (novo === fator) return;
    const area = moldura.current;
    const desvio = clienteX == null ? area.clientWidth / 2 : clienteX - area.getBoundingClientRect().left;
    ancora.current = { posicao: (area.scrollLeft + desvio) / px, desvio };
    setDetalhe(null);
    setFator(novo);
  }

  useLayoutEffect(() => {
    if (!ancora.current) return;
    const { posicao, desvio } = ancora.current;
    moldura.current.scrollLeft = posicao * px - desvio;
    ancora.current = null;
  }, [px]);

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  useEffect(() => {
    const area = moldura.current;
    const roda = e => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomRef.current(fatorAtual.current * Math.exp(-e.deltaY * .01), e.clientX);
    };
    area.addEventListener('wheel', roda, { passive: false });
    return () => area.removeEventListener('wheel', roda);
  }, []);
  const fatorAtual = useRef(fator);
  fatorAtual.current = fator;

  function revelarAutor(id) {
    const area = moldura.current;
    const faixa = document.getElementById(`crono-autor-${id}`);
    const nome = faixa?.querySelector('.crono-nome');
    if (!nome) return;
    const janela = area.getBoundingClientRect();
    const item = nome.getBoundingClientRect();
    if (item.top < janela.top + 44 || item.bottom > janela.bottom) {
      area.scrollTop += (item.top + item.bottom - janela.top - janela.bottom) / 2;
    }
    if (item.left < janela.left || item.right > janela.right) {
      area.scrollLeft += (item.left + item.right - janela.left - janela.right) / 2;
    }
  }

  useLayoutEffect(() => {
    if (!revelarDepois.current) return;
    revelarAutor(revelarDepois.current);
    revelarDepois.current = '';
  }, [filtro]);

  function escolherAutor({ autor, disciplina }) {
    setBusca(autor.nome);
    setSelecionado(autor.id);
    setHover('');
    setDetalhe(null);
    if (filtro && filtro !== disciplina.id) {
      revelarDepois.current = autor.id;
      setFiltro('');
    } else {
      revelarAutor(autor.id);
    }
  }

  function editarBusca(evento) {
    const texto = evento.target.value;
    setBusca(texto);
    setSemResultado(false);
    const entrada = AUTORES_BUSCA.find(({ autor }) => autor.nome === texto);
    if (entrada) escolherAutor(entrada);
  }

  function buscarAutor(evento) {
    evento.preventDefault();
    const termo = normalizar(busca.trim());
    if (!termo) return;
    const entrada = AUTORES_BUSCA.find(({ autor }) => normalizar(autor.nome) === termo)
      || AUTORES_BUSCA.find(({ autor }) => normalizar(autor.nome).includes(termo));
    setSemResultado(!entrada);
    if (entrada) escolherAutor(entrada);
  }

  function trocarDisciplina(evento) {
    const nova = evento.target.value;
    setFiltro(nova);
    setHover('');
    setDetalhe(null);
    moldura.current.scrollTop = 0;
    if (nova && !AUTORES_CRONO.some(({ autor, disciplina }) => autor.id === selecionado && disciplina.id === nova)) setSelecionado('');
  }

  function teclaDiagrama(evento) {
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (evento.key === 'Escape') {
      setDetalhe(null);
      setSelecionado('');
      setHover('');
    } else if (['+', '-', '0'].includes(evento.key)) {
      evento.preventDefault();
      zoom(evento.key === '0' ? 1 : evento.key === '+' ? fator * 1.35 : fator / 1.35);
    }
  }

  function mostrarObra(obra, marcador) {
    const area = moldura.current.getBoundingClientRect();
    const alvo = marcador.getBoundingClientRect();
    const width = Math.min(300, area.width - 16);
    const left = Math.max(area.left + 8, Math.min(alvo.left, area.right - width - 8));
    const acima = alvo.bottom + 110 > area.bottom;
    setDetalhe({ obra, left, width, top: acima ? alvo.top - 6 : alvo.bottom + 6, acima });
  }

  return (
    <article className="pagina pagina-indice crono-pagina" aria-label="Cronologia">
      <div className="crono-ferramentas">
        <form className="campo campo-busca rede-busca" role="search" onSubmit={buscarAutor}>
          <div>
            <button type="submit" aria-label="Buscar na cronologia"><Icone nome="busca" /></button>
            <input type="search" list="autores-no-crono" value={busca} aria-label="Encontrar um autor na cronologia"
              placeholder="Encontrar um autor" onChange={editarBusca} />
            <datalist id="autores-no-crono">{AUTORES_BUSCA.map(({ autor }) => <option key={autor.id} value={autor.nome} />)}</datalist>
          </div>
          {semResultado && <span className="rede-busca-erro" role="status">Autor não encontrado na cronologia.</span>}
        </form>
        <div className="campo crono-filtro">
          <select value={filtro} aria-label="Disciplina" onChange={trocarDisciplina}>
            <option value="">Todas as disciplinas</option>
            {DISCIPLINAS.map(d => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
        </div>
      </div>

      <div className="crono-moldura" ref={moldura} tabIndex={0}
        aria-label="Linha do tempo. Use as setas para rolar, mais ou menos para o zoom e zero para encaixar."
        onKeyDown={teclaDiagrama} onScroll={() => { if (detalhe) setDetalhe(null); }}>
        <div className="crono" style={{ width: largura }}>
          <div className="crono-eixo">
            {marcas.map(ano => <span key={ano} className="crono-marca" style={{ left: xDe(ano) }}>{ano}</span>)}
          </div>
          <div className="crono-faixas">
            <div className="crono-grade" aria-hidden="true">
              {marcas.map(ano => <span key={ano} style={{ left: xDe(ano) }} />)}
              <span className="crono-grade-presente" />
            </div>
            {visiveis.map(({ autor: a, disciplina: d }) => {
              const inicio = xDe(a.nasc);
              const fim = xDe(a.morte ?? ANO_ATUAL);
              const ativo = a.id === selecionado || a.id === hover;
              const escolhido = a.id === selecionado;
              const obras = ativo ? a.obras.filter(o => anosDaObra(o) >= a.nasc && anosDaObra(o) <= ANO_ATUAL) : [];
              const reserva = (a.nome.length + a.periodo.length) * 7 + 35;
              return (
                <div key={a.id} id={`crono-autor-${a.id}`} className={`crono-vida col-${d.coluna}${ativo ? ' ativa' : ''}`}
                  onPointerEnter={e => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') setHover(a.id); }}
                  onPointerLeave={() => { setHover(''); setDetalhe(null); }}>
                  <div className="crono-cabeca-vida" style={{ left: Math.max(0, Math.min(inicio, largura - reserva)) }}>
                    <button type="button" className="crono-nome" aria-pressed={escolhido}
                      title={`${a.nome} · ${a.periodo} · ${d.nome}`}
                      onClick={() => { setSelecionado(escolhido ? '' : a.id); setDetalhe(null); }}>
                      <span>{a.nome}</span><small>{a.periodo}</small>
                    </button>
                    {escolhido && <a className="crono-abrir" href={link('autor', a.id)} aria-label={`Abrir ficha de ${a.nome}`}><Icone /></a>}
                  </div>
                  <span className={`crono-barra${a.morte === null ? ' viva' : ''}`}
                    style={{ left: inicio, width: Math.max(fim - inicio, 1) }} />
                  {obras.map((obra, i) => (
                    <button type="button" className="crono-obra" key={i}
                      style={{ left: xDe(anosDaObra(obra)) }}
                      aria-label={`${obra.ano} · ${obra.titulo}`}
                      onPointerEnter={e => mostrarObra(obra, e.currentTarget)}
                      onPointerLeave={() => setDetalhe(null)}
                      onFocus={e => mostrarObra(obra, e.currentTarget)}
                      onBlur={() => setDetalhe(null)}
                      onClick={e => mostrarObra(obra, e.currentTarget)} />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {detalhe && <div className={`crono-detalhe${detalhe.acima ? ' acima' : ''}`} role="tooltip"
        style={{ left: detalhe.left, top: detalhe.top, width: detalhe.width }}>
        <b>{detalhe.obra.ano}</b><span>{detalhe.obra.titulo}</span>
      </div>}
    </article>
  );
}
