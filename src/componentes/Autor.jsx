import { disciplinaPorNome, iniciais } from '../lib/dados';
import { link } from '../lib/rota';
import { Icone, caminhoOrelhaContorno } from './Interface';

const colunaDe = autor => `col-${disciplinaPorNome[autor.disciplinas[0]].coluna}`;

/** Retrato P&B; sem foto, a prancha vira um campo na cor da coluna com o nome (ou as iniciais, se pequena). */
export function Retrato({ autor, mini = false, className = '' }) {
  const src = mini ? autor.mini : autor.foto;
  if (src) {
    return (
      <div className={`retrato ${className}`}>
        <img src={src} alt="" loading="lazy" decoding="async" />
      </div>
    );
  }
  const palavras = autor.nome.replace(/ & | e /, ' & ').split(' ');
  // a maior palavra ocupa a largura útil da prancha (~0.47em por letra na condensada)
  const maior = Math.max(...palavras.map(p => p.length));
  const tamanho = `${Math.min(24, 84 / (maior * 0.62)).toFixed(1)}cqi`;
  return (
    <div className={`retrato sem-foto ${colunaDe(autor)} ${className}`} aria-hidden="true">
      {mini
        ? <span className="retrato-iniciais">{iniciais(autor.nome)}</span>
        : <span className="retrato-nome" style={{ fontSize: tamanho }}>{palavras.map((p, i) => <span key={i}>{p}</span>)}</span>}
    </div>
  );
}

const ABA_CARD_W = 72, ABA_CARD_H = 24, ABA_CARD_R = 6, ABA_CARD_PAD = ABA_CARD_R + 2;
const ABA_CARD_CAMINHO = caminhoOrelhaContorno(ABA_CARD_W, ABA_CARD_H, ABA_CARD_R, true);
const ABA_CARD_SVG_W = ABA_CARD_W + ABA_CARD_PAD * 2, ABA_CARD_SVG_H = ABA_CARD_H + ABA_CARD_R + 2;

/** Prancha com legenda, usada nas grades de autores. */
export function FiguraAutor({ autor, empilhada = false }) {
  const d = disciplinaPorNome[autor.disciplinas[0]];
  return (
    <a className={`figura-autor col-${d.coluna}${empilhada ? ' empilhada' : ''}`} href={link('autor', autor.id)}>
      <span className="fa-aba">
        <span className="fa-orelha">
          <svg className="fa-orelha-svg" width={ABA_CARD_SVG_W} height={ABA_CARD_SVG_H}
            viewBox={`0 0 ${ABA_CARD_SVG_W} ${ABA_CARD_SVG_H}`} style={{ left: -ABA_CARD_PAD, top: 0 }} aria-hidden="true">
            <path className="aba-fundo" d={ABA_CARD_CAMINHO.fundo} />
            <path className="aba-contorno" d={ABA_CARD_CAMINHO.contorno} />
          </svg>
          <b>{d.endereco}</b>
        </span>
        <Icone />
      </span>
      <span className="fa-pasta">
        {empilhada && (
          <span className="fa-cabeca">
            <span className="fa-nome">{autor.nome}</span>
            <span className="fa-periodo">{autor.periodo}</span>
          </span>
        )}
        <Retrato autor={autor} />
      </span>
      {!empilhada && (
        <span className="fa-legenda">
          <span className="fa-nome">{autor.nome}</span>
          <span className="fa-periodo">{autor.periodo}</span>
        </span>
      )}
    </a>
  );
}

export function ChipAutor({ autor }) {
  return (
    <a className="chip-autor" href={link('autor', autor.id)}>
      <Retrato autor={autor} mini />
      <span>{autor.nome}</span>
    </a>
  );
}

/** Etiqueta de disciplina: endereço na cor da coluna + nome. */
export function EtiquetaDisciplina({ d }) {
  return (
    <a className={`etiqueta col-${d.coluna}`} href={link('disciplina', d.id)}>
      <b>{d.endereco}</b> {d.nome}
    </a>
  );
}
