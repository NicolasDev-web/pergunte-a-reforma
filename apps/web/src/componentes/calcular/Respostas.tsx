"use client";
/**
 * A linha de respostas no topo do resultado: item · valor · cidade · data. Cada uma se edita ali mesmo e o
 * resultado é recalculado, sem começar de novo.
 */
import { useId, useRef, useState } from "react";
import { detalheDoSeletivo, type MunicipioResolvido } from "@reforma/core/contratos";
import { Busca } from "./Busca";
import { CampoCidade, CampoData, CamposSeletivo, CampoValor, classeEscolhida, nomeCidade, Situacao } from "./Campos";
import { comData, type Pedido } from "./Ficha";
import { base, compra, dataBR, hojeISO, lerValor, reais, usaBaseDoPlano, type Resultado } from "./formatar";
import { ERRO, lerExtras, rotuloDoItem, type Candidato, type Extras } from "./fluxo";
import { salvarCidade } from "./preferencias";
import { QualDestes } from "./QualDestes";

type Qual = "item" | "valor" | "cidade" | "data";

export function Respostas(props: {
  r: Resultado;
  pedido: Pedido;
  ocupado: boolean;
  iaDisponivel: boolean;
  onRecalcular: (p: Pedido) => Promise<string | undefined>;
  onPerguntar: (texto: string) => void;
  /** Aberto de fora (ex.: "Escolher outra opção" quando o item falha). */
  aberta?: Qual;
  onAberta: (q?: Qual) => void;
}) {
  const { r, pedido, aberta } = props;
  const id = useId();
  const um = r.itens.length === 1 ? r.itens[0]! : undefined;
  const gatilhos = useRef<Partial<Record<Qual, HTMLButtonElement | null>>>({});
  const fechar = () => {
    const quem = aberta;
    props.onAberta(undefined);
    if (quem) gatilhos.current[quem]?.focus();
  };

  const resposta = (qual: Qual, nome: string, valor: string) => (
    <li>
      <button
        type="button"
        ref={(el) => {
          gatilhos.current[qual] = el;
        }}
        className="resposta"
        aria-expanded={aberta === qual}
        aria-controls={`${id}-editor`}
        aria-label={`Mudar ${nome}: ${valor}`}
        onClick={() => props.onAberta(aberta === qual ? undefined : qual)}
      >
        <span>{valor}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>
    </li>
  );

  const valorAtual = um ? (base(um) ?? pedido.entrada.itens[0]!.valor.toFixed(2)) : compra(r);

  return (
    <div className="respostas" onKeyDown={(e) => e.key === "Escape" && aberta && fechar()}>
      <p className="respostas-dica" aria-hidden="true">
        Toque para mudar
      </p>
      <ul aria-label="Dados usados no cálculo (toque para mudar)">
        {um ? (
          <>
            {resposta("item", "o produto", um.rotulo)}
            {resposta("valor", usaBaseDoPlano(um.cClassTrib) ? "a base do plano" : "o valor", reais(valorAtual))}
          </>
        ) : (
          <li className="resposta resposta-fixa">{r.itens.length} itens</li>
        )}
        {resposta("cidade", "a cidade", nomeCidade(r.local))}
        {resposta("data", "a data", r.data.slice(0, 10) === hojeISO() ? "hoje" : dataBR(r.data))}
      </ul>
      <div id={`${id}-editor`} hidden={!aberta}>
        {aberta && <Editor key={aberta} qual={aberta} {...props} onFeito={fechar} valorInicial={valorAtual.replace(".", ",")} />}
      </div>
    </div>
  );
}

function Editor(props: Parameters<typeof Respostas>[0] & { qual: Qual; onFeito: () => void; valorInicial: string }) {
  const { r, pedido, qual } = props;
  const [valor, setValor] = useState(props.valorInicial);
  const [cidade, setCidade] = useState<MunicipioResolvido | undefined>(r.local);
  const [data, setData] = useState(r.data.slice(0, 10));
  const [erro, setErro] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  const focar = (el: HTMLInputElement | null) => {
    if (el && !campo.current) el.focus();
    campo.current = el;
  };

  const recalcular = async (p: Pedido) => {
    setErro("");
    const falha = await props.onRecalcular(p);
    if (falha) setErro(falha);
    else props.onFeito();
  };

  if (qual === "item") return <TrocarItem {...props} erro={erro} recalcular={recalcular} />;

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const local = { municipio: r.local.codigo };
    if (qual === "valor") {
      const v = lerValor(valor);
      if (!v) {
        setErro(ERRO.valor);
        return campo.current?.focus();
      }
      const itens = [{ ...pedido.entrada.itens[0]!, valor: v }];
      return void recalcular({ ...pedido, entrada: { ...pedido.entrada, itens, local } });
    }
    if (qual === "cidade") {
      if (!cidade) {
        setErro(ERRO.cidade);
        return campo.current?.focus();
      }
      salvarCidade(cidade);
      return void recalcular({ ...pedido, entrada: { ...pedido.entrada, local: { municipio: cidade.codigo } } });
    }
    if (!data || data < "2026-01-01") {
      setErro(ERRO.data);
      return campo.current?.focus();
    }
    void recalcular({ ...pedido, entrada: comData({ ...pedido.entrada, local }, data) });
  };

  return (
    <form className="editor" onSubmit={enviar} noValidate>
      {qual === "valor" && (
        <CampoValor
          valor={valor}
          baseDoPlano={usaBaseDoPlano(pedido.entrada.itens[0]?.cClassTrib)}
          inputRef={focar}
          erro={erro}
          onChange={(v) => {
            setValor(v);
            setErro("");
          }}
        />
      )}
      {qual === "cidade" && (
        <CampoCidade
          rotulo="Em qual cidade?"
          cidade={cidade}
          inputRef={focar}
          erro={erro}
          onEscolher={(m) => {
            setCidade(m);
            setErro("");
          }}
        />
      )}
      {qual === "data" && <CampoData data={data} onChange={setData} inputRef={focar} erro={erro} />}
      <div className="editor-fim">
        <button type="button" className="btn" onClick={props.onFeito}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-pri" disabled={props.ocupado}>
          {props.ocupado ? "Calculando…" : "Atualizar"}
        </button>
      </div>
    </form>
  );
}

/** O item tem alguma pergunta própria (situação, motor do carro, maços)? */
const temPergunta = (c: Candidato) => c.classificacaoAmbigua || !!detalheDoSeletivo(c.codigo);

/** Trocar o produto (ou a situação dele) sem sair do resultado. */
function TrocarItem(
  props: Parameters<typeof Respostas>[0] & {
    onFeito: () => void;
    erro: string;
    recalcular: (p: Pedido) => Promise<void>;
  },
) {
  const { pedido } = props;
  const item = pedido.entrada.itens[0]!;
  const atual = pedido.candidato;
  const [lista, setLista] = useState<{ termo: string; candidatos: Candidato[] }>();
  /** Item novo que ainda precisa da situação. */
  const [novo, setNovo] = useState<{ c: Candidato; termo: string }>();
  const [escolha, setEscolha] = useState<string | undefined>(atual?.classificacaoAmbigua ? item.cClassTrib : undefined);
  const [erroSituacao, setErroSituacao] = useState("");
  const [valorNovo, setValorNovo] = useState("");
  const [erroValor, setErroValor] = useState("");
  const [extras, setExtras] = useState<Extras>({
    combustivel: item.veiculo?.combustivel,
    potencia: item.veiculo?.potenciaCv?.toString(),
    macos: item.quantidade?.toString(),
  });
  const [erroExtras, setErroExtras] = useState("");
  const grupo = useRef<HTMLFieldSetElement>(null);
  const campoValor = useRef<HTMLInputElement>(null);
  const alvo = novo?.c ?? (atual && temPergunta(atual) ? atual : undefined);
  const pedeNovoValor = (c: Candidato) => usaBaseDoPlano(item.cClassTrib) !== usaBaseDoPlano(c.classificacaoProvavel.cClassTrib);

  const aplicar = (c: Candidato, rotulo: string, escolhida?: string) => {
    if (c.semCalculo) return;
    const classe = classeEscolhida(c, escolhida);
    if (!classe) {
      setErroSituacao(ERRO.situacao);
      return grupo.current?.querySelector("input")?.focus();
    }
    const seletivo = lerExtras(c.codigo, extras);
    if ("erro" in seletivo) return setErroExtras(seletivo.erro);
    const valor = pedeNovoValor(c) ? lerValor(valorNovo) : item.valor;
    if (valor === undefined) {
      setErroValor(ERRO.valor);
      return campoValor.current?.focus();
    }
    const codigo = c.nomenclatura === "NBS" ? { nbs: c.codigo } : { ncm: c.codigo };
    void props.recalcular({
      candidato: c,
      entrada: {
        ...pedido.entrada,
        local: { municipio: props.r.local.codigo },
        itens: [{ rotulo, ...codigo, ...seletivo, cst: classe.cst, cClassTrib: classe.cClassTrib, valor }],
      },
    });
  };

  const escolher = (c: Candidato, termo: string) => {
    setLista(undefined);
    setErroSituacao("");
    setErroExtras("");
    setErroValor("");
    setValorNovo("");
    if (!c.semCalculo && !temPergunta(c) && !pedeNovoValor(c)) return aplicar(c, rotuloDoItem(termo, c));
    setNovo({ c, termo });
    setEscolha(undefined);
    setExtras({});
    setTimeout(() => (grupo.current?.querySelector("input") ?? campoValor.current)?.focus(), 0);
  };

  return (
    <div className="editor">
      {lista ? (
        <QualDestes
          termo={lista.termo}
          candidatos={lista.candidatos}
          iaDisponivel={props.iaDisponivel}
          onEscolher={(c) => escolher(c, lista.termo)}
          onNenhum={() => props.onPerguntar(lista.termo)}
          onVoltar={() => setLista(undefined)}
        />
      ) : (
        <>
          <Busca
            rotulo="Trocar o produto ou serviço"
            iaDisponivel={props.iaDisponivel}
            ocupado={props.ocupado}
            focarAoAbrir={!alvo}
            onEscolher={(c, termo) => escolher(c, termo)}
            onQualDestes={(termo, candidatos) => setLista({ termo, candidatos })}
            onPerguntar={props.onPerguntar}
          />
          {alvo?.semCalculo && (
            <p className="alerta" role="alert">
              {alvo.semCalculo}
            </p>
          )}
          {alvo && !alvo.semCalculo && (
            <>
              {novo && <p className="editor-item">{rotuloDoItem(novo.termo, novo.c)}</p>}
              {alvo.classificacaoAmbigua && (
                <Situacao
                  key={alvo.codigo}
                  candidato={alvo}
                  escolha={escolha}
                  grupoRef={grupo}
                  erro={erroSituacao}
                  onEscolher={(v) => {
                    setEscolha(v);
                    setErroSituacao("");
                  }}
                />
              )}
              <CamposSeletivo
                codigo={alvo.codigo}
                extras={extras}
                erro={erroExtras}
                onChange={(x) => {
                  setExtras(x);
                  setErroExtras("");
                }}
              />
              {pedeNovoValor(alvo) && (
                <CampoValor
                  valor={valorNovo}
                  baseDoPlano={usaBaseDoPlano(alvo.classificacaoProvavel.cClassTrib)}
                  erro={erroValor}
                  inputRef={campoValor}
                  onChange={(v) => {
                    setValorNovo(v);
                    setErroValor("");
                  }}
                />
              )}
            </>
          )}
        </>
      )}
      {props.erro && (
        <p className="alerta" role="alert">
          {props.erro}
        </p>
      )}
      {!lista && (
        <div className="editor-fim">
          <button type="button" className="btn" onClick={props.onFeito}>
            Cancelar
          </button>
          {alvo && !alvo.semCalculo && (
            <button
              type="button"
              className="btn btn-pri"
              disabled={props.ocupado}
              onClick={() => aplicar(alvo, novo ? rotuloDoItem(novo.termo, novo.c) : item.rotulo, escolha)}
            >
              {props.ocupado ? "Calculando…" : "Atualizar"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
