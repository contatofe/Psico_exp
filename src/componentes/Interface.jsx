import { link } from '../lib/rota';

export function Icone({ nome = 'seta', ...props }) {
  const caminhos = {
    seta: <><path d="M4 12h15M13 5l7 7-7 7" /></>,
    voltar: <><path d="M20 12H5m6-7-7 7 7 7" /></>,
    busca: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    fechar: <path d="m6 6 12 12M6 18 18 6" />,
    grade: <><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><rect x="14" y="14" width="6" height="6" /></>,
    lista: <><path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1" /></>,
    mapa: <><path d="M4 3v17h17M4 8h17M4 14h17M10 3v17M16 3v17" /><circle cx="13" cy="11" r="2" fill="currentColor" stroke="none" /></>,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{caminhos[nome]}</svg>;
}

export function Voltar({ para = 'mapa', children = 'Voltar ao mapa' }) {
  return <a className="voltar" href={link(para)}><Icone nome="voltar" />{children}</a>;
}

export function AlternarVista({ valor, onChange, opcoes }) {
  return <div className="alternar-vista" role="group" aria-label="Visualização">{opcoes.map(([id, rotulo, icone]) =>
    <button key={id} type="button" aria-pressed={valor === id} onClick={() => onChange(id)}><Icone nome={icone} /><span>{rotulo}</span></button>
  )}</div>;
}

// Geometria da orelha no Figma: esquerda vertical (x=0), direita inclinada a 16.6° (tan θ = 0.298),
// cantos superiores e filetes côncavos inferiores (quando ativa) com o mesmo raio R, sem distorção.
const TAN_A = 0.298008, COS_A = 0.958347, K_TAN = 0.745445, K_DY = 0.714395, K_BRX = 0.212903;

export function caminhoOrelha(w, h, r, ativa, primeira) {
  const pad = r + 2;
  const x0 = pad, xBase = pad + w;
  if (!ativa) {
    const rs = r - 0.5, ext = r + 2, yFim = h + ext;
    const cx = (xBase - 0.5) - h * TAN_A - K_TAN * rs;
    const tx = cx + COS_A * rs, ty = 0.5 + K_DY * rs;
    const xDir = (xBase - 0.5) + ext * TAN_A;
    return `M ${(x0 + 0.5).toFixed(2)} ${yFim} L ${(x0 + 0.5).toFixed(2)} ${r} A ${rs} ${rs} 0 0 1 ${x0 + r} 0.5 L ${cx.toFixed(2)} 0.5 A ${rs} ${rs} 0 0 1 ${tx.toFixed(2)} ${ty.toFixed(2)} L ${xDir.toFixed(2)} ${yFim}`;
  }
  const cx = xBase - h * TAN_A - K_TAN * r;
  const tx = cx + COS_A * r, ty = K_DY * r;
  const br0x = xBase - K_BRX * r, br0y = h - K_DY * r, br1x = xBase + K_TAN * r;
  const esq = primeira
    ? `M ${x0} ${h + 2} L ${x0} ${r}`
    : `M ${x0 - r} ${h + 2} L ${x0 - r} ${h} A ${r} ${r} 0 0 0 ${x0} ${h - r} L ${x0} ${r}`;
  return `${esq} A ${r} ${r} 0 0 1 ${x0 + r} 0 L ${cx.toFixed(2)} 0 A ${r} ${r} 0 0 1 ${tx.toFixed(2)} ${ty.toFixed(2)} L ${br0x.toFixed(2)} ${br0y.toFixed(2)} A ${r} ${r} 0 0 0 ${br1x.toFixed(2)} ${h} L ${br1x.toFixed(2)} ${h + 2} Z`;
}

// Versão com contorno alinhado à borda de 1px de um cartão (usada nas abas de anos das pastas).
export function caminhoOrelhaContorno(w, h, r, primeira) {
  const pad = r + 2;
  const xL = pad + 0.5, yT = 0.5, yB = h + 0.5, rs = r - 0.5;
  const xBase = pad + w - 0.5 + 0.5 * TAN_A;
  const cx = (pad + w - 0.5) - h * TAN_A - K_TAN * rs;
  const tx = cx + COS_A * rs, ty = yT + K_DY * rs;
  const br0x = xBase - K_BRX * r, br0y = yB - K_DY * r, br1x = xBase + K_TAN * r;
  const esq = primeira
    ? `M ${xL} ${(yB + 1.5).toFixed(2)} L ${xL} ${(yT + rs).toFixed(2)}`
    : `M ${(xL - r).toFixed(2)} ${yB} A ${r} ${r} 0 0 0 ${xL} ${(yB - r).toFixed(2)} L ${xL} ${(yT + rs).toFixed(2)}`;
  const contorno = `${esq} A ${rs} ${rs} 0 0 1 ${(xL + rs).toFixed(2)} ${yT} L ${cx.toFixed(2)} ${yT} A ${rs} ${rs} 0 0 1 ${tx.toFixed(2)} ${ty.toFixed(2)} L ${br0x.toFixed(2)} ${br0y.toFixed(2)} A ${r} ${r} 0 0 0 ${br1x.toFixed(2)} ${yB}`;
  const fundo = `${contorno} L ${br1x.toFixed(2)} ${h + 2.5} L ${(primeira ? xL : xL - r).toFixed(2)} ${h + 2.5} Z`;
  return { fundo, contorno };
}
