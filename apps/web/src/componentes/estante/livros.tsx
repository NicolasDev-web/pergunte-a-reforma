import type { ReactNode } from "react";
import { NORMA, URL_LEI } from "@reforma/core/contratos";
import s from "./estante.module.css";

/**
 * Os capítulos de "Entenda a reforma". Cada um é escrito UMA vez e aparece de dois jeitos: em leitura
 * corrida na página (padrão) e, se a pessoa quiser, como livro animado.
 *
 * Regra do projeto: nenhum número de imposto escrito por IA. "O que muda" e "Como funciona" repetem o que
 * o site já publicava; "Quem paga menos" e "A lei em 10 artigos" só mostram percentuais e trechos que vêm
 * dos dados abertos da calculadora oficial (DadosLivros, montado no servidor em src/lib/livros.ts).
 */

export type DadosLivros = {
  setores: {
    setor: string;
    cClassTrib: string;
    descricao: string;
    /** Redução das alíquotas em %, como está nos dados oficiais. */
    reducao: { cbs: number; ibs: number };
    artigo?: string;
  }[];
  artigos: { titulo: string; dispositivo: string; texto: string }[];
};

export type Livro = {
  /** Âncora na página e o antigo ?livro= (links antigos continuam valendo). */
  id: string;
  titulo: string;
  /** Pé da capa (no lugar do autor). */
  assinatura: string;
  /** Cor chapada da lombada, da capa e da faixa do capítulo. */
  tecido: string;
  /** Cor das letras sobre o tecido. */
  lamina: string;
  /** Altura e largura da lombada na estante do topo, em px. */
  altura: number;
  largura: number;
  resumo: string;
  conteudo: ReactNode;
  /** Link no fim do capítulo, só na leitura corrida (dentro do livro animado não há links). */
  link?: { href: string; texto: string };
};

export const SERIE = "Entenda a reforma";

/* ───────── Tipografia do miolo ───────── */

export const P = ({ children, capitular }: { children: ReactNode; capitular?: boolean }) => (
  <p className={`${s.p} ${capitular ? s.capitular : ""}`}>{children}</p>
);
export const H = ({ children }: { children: ReactNode }) => <h3 className={s.h}>{children}</h3>;
const Lei = ({ children }: { children: ReactNode }) => <p className={`${s.p} ${s.lei}`}>{children}</p>;
const Fonte = ({ children }: { children: ReactNode }) => <p className={s.fonte}>{children}</p>;

/** "redução de 60%" / "alíquota zero" / "CBS −100%, IBS −60%" — só a partir dos números dos dados. */
export function frasesReducao({ cbs, ibs }: { cbs: number; ibs: number }): string {
  if (cbs === 0 && ibs === 0) return "Paga a alíquota cheia";
  if (cbs === 100 && ibs === 100) return "Alíquota zero";
  if (cbs === ibs) return `${cbs}% de redução`;
  return `${cbs}% de redução na CBS e ${ibs}% no IBS`;
}

export const SEM_DADOS = (
  <P>
    Este capítulo usa os dados abertos da calculadora oficial, que não estão disponíveis agora. Tente de novo mais tarde.
    {process.env.NODE_ENV !== "production" && " (Desenvolvimento: rode pnpm local para baixar os dados.)"}
  </P>
);

/* ───────── Peças desenhadas com a própria informação ───────── */

export const TROCAS = [
  {
    antigos: ["PIS", "Cofins"],
    novo: "CBS",
    cor: s.novoCbs,
    texto: "Contribuição sobre Bens e Serviços. Federal: o dinheiro vai para a União.",
  },
  {
    antigos: ["ICMS", "ISS"],
    novo: "IBS",
    cor: s.novoIbs,
    texto: "Imposto sobre Bens e Serviços. Dividido entre o estado e a cidade.",
  },
  {
    antigos: ["IPI"],
    novo: "Imposto Seletivo",
    cor: s.novoIs,
    texto: "Só para o que faz mal à saúde ou ao meio ambiente, como cigarro e bebida alcoólica.",
  },
];

/** As tiras antigas (riscadas) viram os blocos novos, na cor que cada tributo tem no site. */
const Troca = () => (
  <ul className={s.troca}>
    {TROCAS.map((t) => (
      <li key={t.novo}>
        <span className={s.antigos}>
          {t.antigos.map((a) => (
            <s key={a} className={s.antigo}>
              {a}
            </s>
          ))}
        </span>
        <span className={s.vira}>{t.antigos.length > 1 ? "viram" : "dá lugar ao"}</span>
        <strong className={`${s.novo} ${t.cor}`}>{t.novo}</strong>
        <span className={s.novoTexto}>{t.texto}</span>
      </li>
    ))}
  </ul>
);

export const ETAPAS = [
  { ano: "2026", texto: "Teste: CBS e IBS aparecem na nota e são descontados de outros tributos.", agora: true },
  { ano: "2027", texto: "A CBS substitui o PIS e a Cofins. Começa o Imposto Seletivo." },
  { ano: "2029 a 2032", texto: "O ICMS e o ISS diminuem ano a ano, e o IBS cresce no lugar deles." },
  { ano: "2033", texto: "Ficam só CBS, IBS e Imposto Seletivo." },
];

const Tempo = () => (
  <ol className={s.tempo}>
    {ETAPAS.map((e) => (
      <li key={e.ano} className={e.agora ? s.agora : undefined}>
        <strong>{e.ano}</strong>
        {e.agora && <span className={s.aqui}>Você está aqui</span>}
        <span>{e.texto}</span>
      </li>
    ))}
  </ol>
);

const Destinos = () => (
  <ul className={s.destinos}>
    <li className={s.novoCbs}>
      <strong>União</strong>
      <span>recebe a CBS</span>
    </li>
    <li className={s.destinoUf}>
      <strong>Seu estado</strong>
      <span>recebe parte do IBS</span>
    </li>
    <li className={s.destinoMun}>
      <strong>Sua cidade</strong>
      <span>recebe parte do IBS</span>
    </li>
  </ul>
);

export const CADEIA = [
  ["Fazenda", "Vende o algodão e paga o imposto sobre ele."],
  ["Fábrica", "Faz o tecido e paga só sobre o que acrescentou."],
  ["Loja", "Vende a camiseta e desconta o que já foi pago."],
  ["Você", "Vê na nota o total, que é a soma das etapas."],
];

const Cadeia = () => (
  <ol className={s.cadeia}>
    {CADEIA.map(([quem, o]) => (
      <li key={quem}>
        <strong>{quem}</strong>
        <span>{o}</span>
      </li>
    ))}
  </ol>
);

/** Glossário: o mesmo texto no livro e nas fichas da página. */
export const GLOSSARIO: [termo: string, definicao: string][] = [
  ["Alíquota", "O percentual do imposto sobre o valor. A lei define a alíquota cheia e os casos com desconto."],
  ["Redução de alíquota", "Desconto que a lei dá para alguns produtos e serviços. Alíquota zero é o desconto total."],
  ["Alíquota efetiva", "A que vale de verdade, depois da redução."],
  ["Crédito", "O imposto que uma empresa já pagou ao comprar e pode descontar quando vende."],
  ["Fato gerador", "O momento em que o imposto passa a ser devido: em geral, a venda ou a prestação do serviço."],
  [
    "NCM e NBS",
    "Os códigos oficiais que identificam o produto (NCM) ou o serviço (NBS). A busca do site encontra o código para você.",
  ],
  ["Simulação", "Conta feita com alíquotas que ainda não são as definitivas, como as de 2027 em diante."],
];

/* ───────── Os capítulos ───────── */

export function montarLivros(dados: DadosLivros | null): Livro[] {
  return [
    {
      id: "o-que-muda",
      titulo: "O que muda",
      assinatura: "Em 3 minutos",
      tecido: "var(--riso-cobalto)",
      lamina: "var(--riso-cartao)",
      altura: 230,
      largura: 62,
      resumo: "Cinco impostos viram dois. E um terceiro para o que faz mal.",
      conteudo: (
        <>
          <P capitular>
            A reforma troca os impostos que já vêm no preço de tudo o que você compra. A troca é feita aos poucos, até 2033.
          </P>
          <H>A troca</H>
          <Troca />
          <H>Vou pagar mais?</H>
          <P>
            Não é um imposto a mais: os novos substituem os antigos, que hoje vêm escondidos no preço. A diferença é que agora o
            valor aparece separado na nota fiscal.
          </P>
          <H>E em 2026?</H>
          <P>
            É um ano de teste. A CBS (0,9%) e o IBS (0,1%) aparecem na nota, mas a lei manda descontar esse valor de outros
            tributos. Você não paga a mais.
          </P>
          <H>Ano a ano</H>
          <Tempo />
          <Fonte>Fonte: Emenda Constitucional 132/2023 e {NORMA}.</Fonte>
        </>
      ),
    },
    {
      id: "como-funciona",
      titulo: "Como funciona",
      assinatura: "Do caixa ao governo",
      tecido: "var(--riso-barro)",
      lamina: "var(--riso-cartao)",
      altura: 206,
      largura: 56,
      resumo: "Do caixa do mercado até o governo, sem mistério.",
      conteudo: (
        <>
          <H>O imposto aparece na nota</H>
          <P>Antes ele ficava escondido no preço. Agora a nota mostra a CBS e o IBS separados do valor do produto.</P>
          <H>Para onde vai o dinheiro</H>
          <P>O IBS vai para o estado e a cidade onde você compra ou usa o serviço, e não onde a empresa fica.</P>
          <Destinos />
          <H>Cada etapa paga só a sua parte</H>
          <P>Cada empresa desconta o imposto que já foi pago antes dela. Assim ele não vira bola de neve.</P>
          <Cadeia />
          <H>Nem tudo paga igual</H>
          <P>
            A lei dá desconto para o essencial e cobra a mais do que faz mal. Por isso a calculadora precisa saber exatamente o
            que você comprou e, quando há dúvida, pergunta antes de calcular.
          </P>
          <Fonte>Fonte: Emenda Constitucional 132/2023 e {NORMA}.</Fonte>
        </>
      ),
    },
    {
      id: "setor-a-setor",
      titulo: "Quem paga menos",
      assinatura: "Setor a setor",
      tecido: "var(--riso-mata)",
      lamina: "var(--riso-cartao)",
      altura: 220,
      largura: 52,
      resumo: "Cesta básica, saúde, escola: o que a lei diz para cada um.",
      conteudo: dados?.setores.length ? (
        <>
          <P capitular>
            A lei não trata tudo igual. Estes são alguns grupos do dia a dia e o que os dados oficiais dizem sobre a CBS e o IBS
            de cada um.
          </P>
          <ul className={s.setores}>
            {dados.setores.map((x) => (
              <li key={x.cClassTrib}>
                <strong>{x.setor}</strong>
                <span className={s.reducao}>{frasesReducao(x.reducao)}</span>
                <span>
                  {x.descricao}.{x.artigo ? ` (${NORMA}, ${x.artigo})` : ""}
                </span>
              </li>
            ))}
          </ul>
          <H>Dinheiro de volta (cashback)</H>
          <P>
            Famílias de baixa renda inscritas no CadÚnico recebem parte do imposto de volta: a CBS a partir de 2027 e o IBS a
            partir de 2029.
          </P>
          <Fonte>Fonte: dados abertos da calculadora oficial da Receita.</Fonte>
        </>
      ) : (
        SEM_DADOS
      ),
    },
    {
      id: "a-lei",
      titulo: "A lei em 10 artigos",
      assinatura: NORMA,
      tecido: "var(--riso-argila)",
      lamina: "var(--riso-cartao)",
      altura: 236,
      largura: 60,
      resumo: "Dez trechos da lei que explicam por que o seu imposto é o que é.",
      link: { href: URL_LEI, texto: "Ler a lei completa no Planalto" },
      conteudo: dados?.artigos.length ? (
        <>
          <P capitular>
            Estes são trechos literais da {NORMA}, como estão nos dados abertos da calculadora oficial da Receita. São os que mais
            aparecem nas compras do dia a dia.
          </P>
          {dados.artigos.map((a) => (
            <div key={a.dispositivo}>
              <H>
                {a.dispositivo} · {a.titulo}
              </H>
              <Lei>{a.texto}</Lei>
            </div>
          ))}
        </>
      ) : (
        SEM_DADOS
      ),
    },
    {
      id: "glossario",
      titulo: "Glossário",
      assinatura: "Palavras da reforma",
      tecido: "var(--riso-sol)",
      lamina: "var(--riso-tinta)",
      altura: 196,
      largura: 54,
      resumo: "As palavras que aparecem nas respostas, sem juridiquês.",
      conteudo: (
        <>
          {GLOSSARIO.map(([termo, def]) => (
            <div key={termo}>
              <H>{termo}</H>
              <P>{def}</P>
            </div>
          ))}
        </>
      ),
    },
  ];
}
