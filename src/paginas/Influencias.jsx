import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { autores, autorPorId, colunas, disciplinas } from '../lib/dados';
import { useTitulo } from '../lib/rota';
import { normalizar } from '../componentes/Busca';
import { Icone } from '../componentes/Interface';

const LARGURA_BLOCO = 326, ENTRE_COLUNAS = 28, ENTRE_BLOCOS = 12;
const BORDA = 20, ALTURA_NO = 18;
const LARGURA = 1 + colunas.length * LARGURA_BLOCO + (colunas.length - 1) * ENTRE_COLUNAS;

const arestas = autores.flatMap(a => a.influencias.filter(id => autorPorId[id]).map(de => ({ de, para: a.id })));
const naRede = new Set(arestas.flatMap(e => [e.de, e.para]));
const autoresRede = autores.filter(a => naRede.has(a.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));

function rotuloCurto(nome, limite) {
  return nome.length > limite ? nome.slice(0, limite - 1).trimEnd() + '…' : nome;
}

function nomeCompacto(nome) {
  if (nome.length <= 13) return nome;
  const nomes = nome.split(' ');
  const ultimo = nomes.at(-1);
  return rotuloCurto(ultimo.length > 3 ? ultimo : nome, 14);
}

const larguraNo = rotulo => rotulo.length * 6 + 14;

const nosPorId = new Map();
const blocos = [];
const alturas = colunas.map(() => BORDA);
for (const disciplina of [...disciplinas].sort((a, b) =>
  a.coluna - b.coluna || a.linha - b.linha || a.nome.localeCompare(b.nome, 'pt')
)) {
  const membros = disciplina.autores.filter(a => naRede.has(a.id) && a.disciplinas[0] === disciplina.nome);
  if (!membros.length) continue;
  const { coluna } = disciplina;
  const y = alturas[coluna];
  const altura = 30 + Math.ceil(membros.length / 3) * 22;
  blocos.push({ disciplina, y, altura, total: membros.length });
  membros.forEach((autor, i) => {
    nosPorId.set(autor.id, {
      celula: i % 3,
      y: y + 28 + Math.floor(i / 3) * 22,
      coluna,
      curto: nomeCompacto(autor.nome),
      longo: rotuloCurto(autor.nome, 14),
    });
  });
  alturas[coluna] += altura + ENTRE_BLOCOS;
}
const ALTURA = Math.max(...alturas) - ENTRE_BLOCOS + BORDA;
const idsNaOrdem = [...nosPorId.keys()];

function caminho(a, b, larguraA, larguraB, limite) {
  const ay = a.y + ALTURA_NO / 2, by = b.y + ALTURA_NO / 2;
  if (a.x === b.x) {
    const cabeEsquerda = a.x >= 46;
    const cabeDireita = b.x + Math.max(larguraA, larguraB) + 46 <= limite;
    const lado = !cabeEsquerda || (cabeDireita && by >= ay) ? 1 : -1;
    const ax = lado > 0 ? a.x + larguraA : a.x;
    const bx = lado > 0 ? b.x + larguraB + 2 : b.x - 2;
    const curva = lado * Math.min(44, Math.max(16, Math.abs(ay - by) * .31));
    return `M${ax},${ay} C${ax + curva},${ay} ${bx + curva},${by} ${bx},${by}`;
  }
  const lado = b.x > a.x ? 1 : -1;
  const ax = lado > 0 ? a.x + larguraA : a.x;
  const bx = lado > 0 ? b.x - 2 : b.x + larguraB + 2;
  const curva = Math.min(172, Math.abs(bx - ax) * .48) * lado;
  const arco = ay === by ? -14 * lado : 0;
  return `M${ax},${ay} C${ax + curva},${ay + arco} ${bx - curva},${by + arco} ${bx},${by}`;
}

function Grafo({ largura, selecionado, onSelecionar, zoom, grafico, nos }) {
  const [hover, setHover] = useState('');
  const foco = hover || selecionado;
  const { larguraBloco, inicioColuna, posicoes } = useMemo(() => {
    const larguraBloco = LARGURA_BLOCO + (largura - LARGURA) / colunas.length;
    const inicioColuna = coluna => .5 + coluna * (larguraBloco + ENTRE_COLUNAS);
    const larguraCelula = (larguraBloco - 20) / 3;
    const posicoes = new Map([...nosPorId].map(([id, no]) => [
      id, { ...no, x: inicioColuna(no.coluna) + 9 + no.celula * larguraCelula },
    ]));
    return { larguraBloco, inicioColuna, posicoes };
  }, [largura]);
  const ligacoes = foco ? arestas.filter(e => e.de === foco || e.para === foco) : [];
  const ligados = new Set(ligacoes.flatMap(e => [e.de, e.para]));
  const rotulos = new Map([...posicoes].map(([id, p]) => [
    id, ligados.has(id) || zoom >= 1.75 ? p.longo : p.curto,
  ]));

  function teclaNo(evento, id, indice) {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      onSelecionar(id);
    } else if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(evento.key)) {
      evento.preventDefault();
      const passo = evento.key === 'ArrowLeft' || evento.key === 'ArrowUp' ? -1 : 1;
      nos.current.get(idsNaOrdem[(indice + passo + idsNaOrdem.length) % idsNaOrdem.length])?.focus();
    }
  }

  return (
    <svg ref={grafico} className="rede" viewBox={`0 0 ${largura} ${ALTURA}`} role="group" aria-label="Rede de influências entre autores">
      <defs>
        {colunas.map((_, coluna) => (
          <marker key={coluna} id={`rede-seta-${coluna}`} className={`col-${coluna}`}
            viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7"
            markerHeight="7" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M0 0 10 5 0 10Z" />
          </marker>
        ))}
      </defs>
      {blocos.map(({ disciplina: d, y, altura, total }) => {
        const x = inicioColuna(d.coluna);
        return (
          <g key={d.id} className={`rede-grupo col-${d.coluna}`}>
            <title>{d.nome}</title>
            <rect className="rede-bloco" x={x} y={y} width={larguraBloco} height={altura} rx="5" />
            <path className="rede-divisoria" d={`M${x + 10} ${y + 24}h${larguraBloco - 20}`} />
            <text className="rede-bloco-nome" x={x + 10} y={y + 17}>{rotuloCurto(d.nome, 43)}</text>
            <text className="rede-bloco-contagem" x={x + larguraBloco - 10} y={y + 17}>{total}</text>
          </g>
        );
      })}
      <g aria-hidden="true" pointerEvents="none">
        {ligacoes.map(({ de, para }) => {
          const vizinho = para === foco ? de : para;
          const nivel = posicoes.get(vizinho).coluna;
          return (
            <path key={`${de}>${para}`}
              d={caminho(posicoes.get(de), posicoes.get(para), larguraNo(rotulos.get(de)), larguraNo(rotulos.get(para)), largura)}
              className={`rede-aresta col-${nivel}`} markerEnd={`url(#rede-seta-${nivel})`} />
          );
        })}
      </g>
      {[...posicoes].map(([id, p], indice) => {
        const rotulo = rotulos.get(id);
        const escolhido = id === selecionado;
        const classe = ligados.has(id) ? ' ligado' : foco ? ' apagado' : '';
        return (
          <g key={id} role="button" tabIndex={escolhido || (!selecionado && indice === 0) ? 0 : -1}
            ref={no => { if (no) nos.current.set(id, no); else nos.current.delete(id); }}
            aria-label={autorPorId[id].nome} aria-pressed={escolhido}
            onPointerEnter={e => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') setHover(id); }}
            onPointerLeave={() => setHover('')}
            onClick={() => onSelecionar(id)} onKeyDown={e => teclaNo(e, id, indice)}
            className={`rede-no col-${p.coluna}${classe}${foco === id ? ' foco' : ''}`}>
            <title>{autorPorId[id].nome}</title>
            <rect x={p.x} y={p.y} width={larguraNo(rotulo)} height={ALTURA_NO} rx="3" />
            <text x={p.x + 7} y={p.y + ALTURA_NO / 2}>{rotulo}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Influencias() {
  useTitulo('Influências');
  const [selecionado, setSelecionado] = useState('');
  const [busca, setBusca] = useState('');
  const [semResultado, setSemResultado] = useState(false);
  const [areaUtil, setAreaUtil] = useState({ largura: LARGURA, altura: ALTURA });
  const [zoom, setZoom] = useState(1);
  const [arrastando, setArrastando] = useState(false);
  const painel = useRef(null);
  const grafico = useRef(null);
  const nos = useRef(new Map());
  const arraste = useRef(null);
  const centroZoom = useRef(null);
  const ajuste = Math.min(areaUtil.largura / LARGURA, areaUtil.altura / ALTURA);
  const largura = Math.max(LARGURA, areaUtil.largura / ajuste);
  const escala = ajuste * zoom;

  useLayoutEffect(() => {
    const area = painel.current;
    function ajustar() {
      const { width, height } = area.getBoundingClientRect();
      if (!width || !height) return;
      setAreaUtil(anterior => anterior.largura === width && anterior.altura === height
        ? anterior : { largura: width, altura: height });
    }
    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(area);
    return () => observador.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!centroZoom.current) return;
    const area = painel.current, svg = grafico.current;
    const { x, y } = centroZoom.current;
    const janela = area.getBoundingClientRect(), desenho = svg.getBoundingClientRect();
    area.scrollLeft += desenho.left - janela.left + x * desenho.width - area.clientWidth / 2;
    area.scrollTop += desenho.top - janela.top + y * desenho.height - area.clientHeight / 2;
    centroZoom.current = null;
  }, [zoom]);

  function mudarZoom(valor) {
    const proximo = Math.max(1, Math.min(6, valor));
    if (proximo === zoom) return;
    const area = painel.current, svg = grafico.current;
    const janela = area.getBoundingClientRect(), desenho = svg.getBoundingClientRect();
    centroZoom.current = {
      x: (janela.left + area.clientWidth / 2 - desenho.left) / desenho.width,
      y: (janela.top + area.clientHeight / 2 - desenho.top) / desenho.height,
    };
    setZoom(proximo);
  }

  function selecionarNo(id) {
    setSelecionado(selecionado === id ? '' : id);
  }

  function teclaDiagrama(evento) {
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (evento.key === 'Escape') {
      setSelecionado('');
      return;
    }
    const escalas = { '+': zoom * 1.4, '-': zoom / 1.4, 0: 1 };
    const proximo = escalas[evento.key];
    if (typeof proximo !== 'number') return;
    evento.preventDefault();
    mudarZoom(proximo);
  }

  function buscarAutor(evento) {
    evento.preventDefault();
    const termo = normalizar(busca.trim());
    if (!termo) return;
    const autor = autoresRede.find(a => normalizar(a.nome) === termo)
      || autoresRede.find(a => normalizar(a.nome).includes(termo));
    setSemResultado(!autor);
    if (autor) revelarAutor(autor);
  }

  function revelarAutor(autor) {
    setSelecionado(autor.id);
    setBusca(autor.nome);
    const area = painel.current;
    const janela = area.getBoundingClientRect();
    const no = nos.current.get(autor.id).getBoundingClientRect();
    if (no.left < janela.left || no.right > janela.right) area.scrollLeft += (no.left + no.right - janela.left - janela.right) / 2;
    if (no.top < janela.top || no.bottom > janela.bottom) area.scrollTop += (no.top + no.bottom - janela.top - janela.bottom) / 2;
  }

  function editarBusca(evento) {
    const texto = evento.target.value;
    setBusca(texto);
    setSemResultado(false);
    const autor = autoresRede.find(a => a.nome === texto);
    if (autor) revelarAutor(autor);
  }

  function iniciarArraste(evento) {
    if (evento.pointerType !== 'mouse' || evento.button !== 0 || evento.target.closest('.rede-no')) return;
    const area = evento.currentTarget;
    if (area.scrollWidth <= area.clientWidth && area.scrollHeight <= area.clientHeight) return;
    arraste.current = { x: evento.clientX, y: evento.clientY, left: area.scrollLeft, top: area.scrollTop };
    area.setPointerCapture(evento.pointerId);
    setArrastando(true);
  }

  function moverArraste(evento) {
    if (!arraste.current) return;
    const { x, y, left, top } = arraste.current;
    evento.currentTarget.scrollLeft = left - (evento.clientX - x);
    evento.currentTarget.scrollTop = top - (evento.clientY - y);
  }

  function finalizarArraste() {
    arraste.current = null;
    setArrastando(false);
  }

  return (
    <article className="pagina pagina-indice rede-pagina" aria-label="Rede de influências">
      <div className="rede-ferramentas">
        <form className="campo campo-busca rede-busca" role="search" onSubmit={buscarAutor}>
          <div>
            <button type="submit" aria-label="Buscar na rede"><Icone nome="busca" /></button>
            <input type="search" list="autores-na-rede" value={busca} aria-label="Encontrar um autor na rede"
              placeholder="Encontrar um autor" onChange={editarBusca} />
            <datalist id="autores-na-rede">{autoresRede.map(autor => <option key={autor.id} value={autor.nome} />)}</datalist>
          </div>
          {semResultado && <span className="rede-busca-erro" role="status">Autor não encontrado na rede.</span>}
        </form>
        <span>{autoresRede.length} autores · {arestas.length} conexões</span>
      </div>

      <div ref={painel} className={`rede-janela${arrastando ? ' arrastando' : ''}${zoom > 1 ? ' ampliada' : ''}`}
        tabIndex={0} aria-label="Diagrama de influências. Use mais ou menos para ajustar o zoom, zero para encaixar e Escape para limpar o foco."
        onKeyDown={teclaDiagrama}
        onPointerDown={iniciarArraste} onPointerMove={moverArraste} onLostPointerCapture={finalizarArraste}>
        <div className="rede-prancheta" style={{ '--rede-largura': `${areaUtil.largura * zoom}px`, '--rede-altura': `${ALTURA * escala}px` }}>
          <Grafo largura={largura} selecionado={selecionado}
            onSelecionar={selecionarNo} zoom={zoom} grafico={grafico} nos={nos} />
        </div>
      </div>
    </article>
  );
}
