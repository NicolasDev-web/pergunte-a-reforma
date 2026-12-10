/**
 * "Entenda a reforma" na página: cada capítulo é uma cena sangrada, na cor da lombada, com a arte
 * misturada à informação (ADR-009). O texto fica sempre sobre papel; a arte é decorativa (aria-hidden)
 * e nada é dito só por ela. O mesmo conteúdo, em leitura corrida, continua no livro ("Ler como livro").
 *
 * Os textos e dados vêm de livros.tsx (escritos uma vez) e dos dados abertos da calculadora oficial.
 */
import type { CSSProperties, ReactNode } from "react";
import { NORMA, URL_LEI } from "@reforma/core/contratos";
import { Papel } from "../arte/Papel";
import {
  Balanca,
  Casas,
  Dicionario,
  Fabrica,
  Fazenda,
  Loja,
  MapaEstado,
  MoedaDeVolta,
  NotaComTributos,
  PilhaAno,
  PilhaCredito,
  Predio,
  Sacola,
  SpotSetor,
} from "../arte/Spots";
import { CADEIA, ETAPAS, frasesReducao, GLOSSARIO, SEM_DADOS, TROCAS, type DadosLivros, type Livro } from "./livros";
import s from "./capitulos.module.css";

const COR_NOVO: Record<string, string> = { CBS: s.cbs!, IBS: s.ibs!, "Imposto Seletivo": s.is! };

/** Rótulo de cena: etiqueta em marca-texto, legível sobre qualquer fundo. */
const Rotulo = ({ children }: { children: ReactNode }) => <h3 className={s.rotulo}>{children}</h3>;

function Cabeca({ l, onLer, children }: { l: Livro; onLer: () => void; children?: ReactNode }) {
  return (
    <div className={s.cabeca}>
      <Papel forma="tira" className={`tira-titulo ${s.tira}`}>
        <h2 id={`${l.id}-titulo`}>{l.titulo}</h2>
        <p className="linha-fina">{children ?? l.resumo}</p>
      </Papel>
      <button type="button" className={`btn btn-peq ${s.ler}`} onClick={onLer}>
        Ler como livro
      </button>
    </div>
  );
}

function Fonte({ children }: { children: ReactNode }) {
  return <p className={s.fonte}>{children}</p>;
}

export function Capitulo({ l, dados, onLer }: { l: Livro; dados: DadosLivros | null; onLer: () => void }) {
  const corpo = CORPOS[l.id];
  return (
    <section
      id={l.id}
      className={`${s.cap} ${s[`cap-${l.id}`] ?? ""}`}
      style={{ "--fundo": l.tecido } as CSSProperties}
      aria-labelledby={`${l.id}-titulo`}
    >
      <div className={s.dentro}>{corpo ? corpo(l, dados, onLer) : null}</div>
    </section>
  );
}

const CORPOS: Record<string, (l: Livro, dados: DadosLivros | null, onLer: () => void) => ReactNode> = {
  "o-que-muda": (l, _d, onLer) => (
    <>
      <Cabeca l={l} onLer={onLer}>
        A reforma troca os impostos que já vêm no preço de tudo o que você compra. A troca é feita aos poucos, até 2033.
      </Cabeca>

      <Rotulo>A troca</Rotulo>
      <ol className={s.troca}>
        {TROCAS.map((t) => (
          <li key={t.novo} className={s.trocaLinha}>
            <span className={s.velhos}>
              {t.antigos.map((a) => (
                <s key={a} className={s.tiraVelha}>
                  {a}
                </s>
              ))}
            </span>
            <span className={s.seta}>
              <span className={s.vira}>{t.antigos.length > 1 ? "viram" : "dá lugar ao"}</span>
              <svg viewBox="0 0 160 40" aria-hidden="true" focusable="false">
                <path
                  d="M4 28 C 40 4 100 4 140 22"
                  fill="none"
                  stroke="var(--cartao)"
                  strokeWidth="5"
                  strokeDasharray="1 12"
                  strokeLinecap="round"
                />
                <path
                  d="M128 10 L148 24 L126 34"
                  fill="none"
                  stroke="var(--cartao)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className={s.novo}>
              <strong className={`${s.novoNome} ${COR_NOVO[t.novo] ?? ""}`}>{t.novo}</strong>
              <span>{t.texto}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className={s.duas}>
        <Papel forma="cupom" className={s.nota}>
          <h3>Vou pagar mais?</h3>
          <p>
            Não é um imposto a mais: os novos substituem os antigos, que hoje vêm escondidos no preço. A diferença é que agora o
            valor aparece separado na nota fiscal.
          </p>
        </Papel>
        <Papel forma="cupom" className={s.nota}>
          <span className={s.carimbo} aria-hidden="true">
            2026 · teste
          </span>
          <h3>E em 2026?</h3>
          <p>
            É um ano de teste. A CBS (0,9%) e o IBS (0,1%) aparecem na nota, mas a lei manda descontar esse valor de outros
            tributos. Você não paga a mais.
          </p>
        </Papel>
      </div>

      <Rotulo>Ano a ano</Rotulo>
      <ol className={s.estrada}>
        {ETAPAS.map((e) => (
          <li key={e.ano} className={e.agora ? s.agora : undefined}>
            <PilhaAno ano={e.ano} />
            <span className={s.marco} aria-hidden="true" />
            <div className={s.etapa}>
              <strong>{e.ano}</strong>
              {e.agora && <span className={s.aqui}>Você está aqui</span>}
              <span>{e.texto}</span>
            </div>
          </li>
        ))}
      </ol>
      <p className={s.legenda}>
        <span className={s.lKraft} /> impostos de hoje <span className={s.lCbs} /> CBS <span className={s.lIbs} /> IBS{" "}
        <span className={s.lIs} /> Imposto Seletivo · desenho sem escala
      </p>
      <Fonte>Fonte: Emenda Constitucional 132/2023 e {NORMA}.</Fonte>
    </>
  ),

  "como-funciona": (l, _d, onLer) => (
    <>
      <Cabeca l={l} onLer={onLer} />

      <div className={s.cenaNota}>
        <div className={s.notaArte}>
          <NotaComTributos />
        </div>
        <Papel forma="tira" className={s.cartao}>
          <h3>O imposto aparece na nota</h3>
          <p>Antes ele ficava escondido no preço. Agora a nota mostra a CBS e o IBS separados do valor do produto.</p>
        </Papel>
      </div>

      <Rotulo>Para onde vai o dinheiro</Rotulo>
      <p className={`${s.solto} ${s.centro}`}>
        O IBS vai para o estado e a cidade onde você compra ou usa o serviço, e não onde a empresa fica.
      </p>
      <div className={s.destinos}>
        <svg className={s.canos} viewBox="0 0 1200 150" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {[
            ["M600 0 C 600 80 200 60 200 150", "var(--cbs)"],
            ["M600 0 C 600 90 600 60 600 150", "var(--ibs-uf)"],
            ["M600 0 C 600 80 1000 60 1000 150", "var(--ibs-mun)"],
          ].map(([d, c]) => (
            <g key={d}>
              <path d={d} fill="none" stroke="var(--tinta)" strokeWidth="26" vectorEffect="non-scaling-stroke" />
              <path d={d} fill="none" stroke={c} strokeWidth="18" vectorEffect="non-scaling-stroke" />
              <path
                d={d}
                fill="none"
                stroke="var(--cartao)"
                strokeWidth="3"
                strokeDasharray="10 14"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
        </svg>
        <ul>
          <li>
            <Predio />
            <strong>União</strong>
            <span>
              recebe a <b className={s.mCbs}>CBS</b>
            </span>
          </li>
          <li>
            <MapaEstado />
            <strong>Seu estado</strong>
            <span>
              recebe parte do <b className={s.mIbs}>IBS</b>
            </span>
          </li>
          <li>
            <Casas />
            <strong>Sua cidade</strong>
            <span>
              recebe parte do <b className={s.mIbs}>IBS</b>
            </span>
          </li>
        </ul>
      </div>

      <Rotulo>Cada etapa paga só a sua parte</Rotulo>
      <p className={s.solto}>Cada empresa desconta o imposto que já foi pago antes dela. Assim ele não vira bola de neve.</p>
      <ol className={s.cadeia}>
        {CADEIA.map(([quem, o], i) => {
          const Arte = [Fazenda, Fabrica, Loja, Sacola][i]!;
          const ultima = i === CADEIA.length - 1;
          return (
            <li key={quem}>
              <Arte />
              <PilhaCredito antes={i} agora={ultima ? 0 : 1} total={ultima} />
              <div className={s.etapa}>
                <strong>{quem}</strong>
                <span>{o}</span>
              </div>
            </li>
          );
        })}
      </ol>
      <p className={s.legenda}>
        <span className={s.lCbs} /> imposto pago nesta etapa <span className={s.lHachura} /> já pago antes: vira crédito e é
        descontado <span className={s.lSol} /> o total que você vê na nota · sem escala
      </p>

      <div className={s.cenaBalanca}>
        <Balanca />
        <Papel forma="cupom" className={s.nota}>
          <h3>Nem tudo paga igual</h3>
          <p>
            A lei dá desconto para o essencial e cobra a mais do que faz mal. Por isso a calculadora precisa saber exatamente o
            que você comprou e, quando há dúvida, pergunta antes de calcular.
          </p>
        </Papel>
      </div>
      <Fonte>Fonte: Emenda Constitucional 132/2023 e {NORMA}.</Fonte>
    </>
  ),

  "setor-a-setor": (l, dados, onLer) => (
    <>
      <Cabeca l={l} onLer={onLer}>
        A lei não trata tudo igual. Alguns grupos do dia a dia e o que os dados oficiais dizem sobre a CBS e o IBS de cada um.
      </Cabeca>
      {dados?.setores.length ? (
        <>
          <ul className={s.etiquetas}>
            {dados.setores.map((x) => (
              <li key={x.cClassTrib}>
                <SpotSetor cClassTrib={x.cClassTrib} />
                <strong>{x.setor}</strong>
                <span className={s.reducao}>{frasesReducao(x.reducao)}</span>
                <span className={s.desc}>
                  {x.descricao}.{x.artigo ? ` (${NORMA}, ${x.artigo})` : ""}
                </span>
              </li>
            ))}
          </ul>
          <div className={s.cenaBalanca}>
            <MoedaDeVolta />
            <Papel forma="cupom" className={s.nota}>
              <h3>Dinheiro de volta (cashback)</h3>
              <p>
                Famílias de baixa renda inscritas no CadÚnico recebem parte do imposto de volta: a CBS a partir de 2027 e o IBS a
                partir de 2029.
              </p>
            </Papel>
          </div>
          <Fonte>Fonte: dados abertos da calculadora oficial da Receita.</Fonte>
        </>
      ) : (
        <div className={s.semDados}>{SEM_DADOS}</div>
      )}
    </>
  ),

  "a-lei": (l, dados, onLer) => (
    <>
      <Cabeca l={l} onLer={onLer}>
        Trechos literais da {NORMA}, como estão nos dados abertos da calculadora oficial. Toque num artigo para ler.
      </Cabeca>
      {dados?.artigos.length ? (
        <>
          <ul className={s.fichas}>
            {dados.artigos.map((a) => (
              <li key={a.dispositivo}>
                <details>
                  <summary>
                    <span className={s.aba}>{a.dispositivo}</span>
                    <span className={s.fichaTitulo}>{a.titulo}</span>
                    <span className={s.abrir} aria-hidden="true" />
                  </summary>
                  <blockquote>{a.texto}</blockquote>
                </details>
              </li>
            ))}
          </ul>
          <p className={s.solto}>
            <a href={URL_LEI} target="_blank" rel="noreferrer" className={s.linkClaro}>
              Ler a lei completa no Planalto
            </a>
          </p>
        </>
      ) : (
        <div className={s.semDados}>{SEM_DADOS}</div>
      )}
    </>
  ),

  glossario: (l, _d, onLer) => (
    <>
      <Cabeca l={l} onLer={onLer} />
      <dl className={s.glossario}>
        {GLOSSARIO.map(([termo, def]) => (
          <div key={termo}>
            <dt>{termo}</dt>
            <dd>{def}</dd>
          </div>
        ))}
        <div className={s.glossArte} aria-hidden="true">
          <Dicionario />
        </div>
      </dl>
    </>
  ),
};
