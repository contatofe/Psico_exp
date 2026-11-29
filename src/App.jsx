import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { autorPorId, disciplinaPorId } from './lib/dados';
import { link, useRota, useTitulo } from './lib/rota';
import { Busca } from './componentes/Busca';
import Inicio, { PaginaMapa } from './paginas/Inicio';
import Autores from './paginas/Autores';
import Autor from './paginas/Autor';
import Disciplina from './paginas/Disciplina';
import { Teorias } from './paginas/Teoria';
import Influencias from './paginas/Influencias';
import Cronologia from './paginas/Cronologia';
import Sobre from './paginas/Sobre';
import { Icone, caminhoOrelha } from './componentes/Interface';

const MENU = [['mapa', 'mapa'], ['autores', 'autores'], ['teorias', 'teorias'], ['influencias', 'redes'], ['cronologia', 'crono'], ['sobre', 'sobre']];
const ABAS = [['', ''], ...MENU];
const SECAO = { autor: 'autores', disciplina: 'mapa' };

function pagina(nome, id) {
  switch (nome) {
    case '': return <Inicio />;
    case 'mapa': return <PaginaMapa key={id || 'todos'} coluna={id} />;
    case 'autores': return <Autores />;
    case 'teorias': return <Teorias />;
    case 'influencias': return <Influencias />;
    case 'cronologia': return <Cronologia />;
    case 'sobre': return <Sobre />;
    case 'autor': return autorPorId[id] && <Autor key={id} autor={autorPorId[id]} />;
    case 'disciplina': return disciplinaPorId[id] && <Disciplina key={id} disciplina={disciplinaPorId[id]} />;
  }
}

function NaoEncontrada() {
  useTitulo('Página não encontrada');
  return (
    <div className="pagina nao-encontrada">
      <h1>Fora do mapa</h1>
      <p className="lede">Este endereço não existe ou mudou. <a href="#/mapa">Voltar ao mapa</a>.</p>
    </div>
  );
}

export default function App() {
  const [nome, id] = useRota();
  const [buscando, setBuscando] = useState(false);
  const navRef = useRef(null);
  const [medidas, setMedidas] = useState({ w: 116, w0: 116, h: 36, r: 10 });

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const medir = () => {
      const els = nav.querySelectorAll('.orelha');
      if (els.length < 2) return;
      const h = els[1].offsetHeight || 36;
      const r = h <= 33 ? 9 : 10;
      setMedidas({ w0: els[0].offsetWidth || 116, w: els[1].offsetWidth || 116, h, r });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(nav);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const atalho = e => {
      const digitando = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable;
      if ((!digitando && e.key === '/') || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        setBuscando(true);
      }
    };
    addEventListener('keydown', atalho);
    return () => removeEventListener('keydown', atalho);
  }, []);

  useEffect(() => {
    document.querySelector('.orelha[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [nome]);

  const secaoAtual = SECAO[nome] ?? nome;
  const indiceAtivo = Math.max(0, ABAS.findIndex(([rota]) => rota === secaoAtual));
  const { w, w0, h, r } = medidas;
  const pad = r + 2, extraAbaixo = r + 2;

  return (
    <>
      <a className="pular" href="#conteudo" onClick={e => { e.preventDefault(); document.getElementById('conteudo').focus(); }}>
        Pular para o conteúdo
      </a>
      <header className="topo">
        <nav ref={navRef} className="abas" aria-label="Principal">
          {ABAS.map(([rota, rotulo], i) => {
            const atual = secaoAtual === rota;
            const larg = i === 0 ? w0 : w;
            const svgW = larg + pad * 2, svgH = h + extraAbaixo;
            return (
              <a key={rota} className="orelha" href={link(rota)} aria-current={atual ? 'page' : undefined}
                aria-label={rota ? undefined : 'Início'}
                style={{ zIndex: atual ? 30 : 12 - Math.abs(i - indiceAtivo) }}>
                <svg className="orelha-svg" width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`}
                  style={{ left: -pad, top: 0 }} aria-hidden="true">
                  <path d={caminhoOrelha(larg, h, r, atual, i === 0)} />
                </svg>
                <span className="orelha-rotulo">{rotulo || '//'}</span>
              </a>
            );
          })}
        </nav>
        <button className="botao-busca" onClick={() => setBuscando(true)} aria-label="Buscar (atalho: /)">
          <Icone nome="busca" />
        </button>
      </header>

      <main id="conteudo" tabIndex={-1} className={'folha' + (secaoAtual === '' ? ' folha-capa' : '')}>
        {pagina(nome, id) || <NaoEncontrada />}
      </main>

      {buscando && <Busca onFechar={() => setBuscando(false)} />}
    </>
  );
}
