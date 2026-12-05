import { Link } from 'react-router-dom'

const CONTACT = 'contato@appmeulugar.com.br'
const OPT_OUT_URL = 'https://appmeulugar.com.br/descadastrar'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  )
}

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-2 text-2xl font-bold">AppMeuLugar — Plataforma de Conexão Imobiliária</h1>
      <p className="mb-1 text-sm text-muted-foreground">Última atualização: Dezembro de 2025.</p>
      <p className="mb-1 text-sm text-muted-foreground">
        Operadora: <strong>W3 Mobilidade S/A</strong>.
      </p>
      <p className="mb-8 text-sm text-muted-foreground">
        CNPJ: <strong>55.152.287/0001-67</strong>.
      </p>

      <div className="space-y-6">
        <Section title="1. Identificação e Natureza da Plataforma">
          <p>
            O AppMeuLugar é uma plataforma de intermediação tecnológica que conecta Interessados a
            Corretores habilitados pelo CRECI. A plataforma não atua como imobiliária, não vende
            imóveis e não representa as partes em nenhuma negociação.
          </p>
          <p>
            O modelo é invertido (demanda-first): o Interessado publica o que procura e os
            Corretores respondem com apresentações de imóveis compatíveis, além de poderem anunciar
            imóveis na plataforma.
          </p>
        </Section>

        <Section title="2. Autonomia na Comunicação">
          <p>
            A plataforma não monitora nem filtra as mensagens trocadas entre os usuários, salvo em
            caso de denúncia. Os dados de contato dos usuários não são revelados automaticamente a
            outro usuário. A plataforma não é responsável por acordos firmados fora dela.
          </p>
        </Section>

        <Section title="3. Perfis de Usuário">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Perfil
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Descrição
                  </th>
                </tr>
              </thead>
              <tbody className="align-top">
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Interessado
                  </th>
                  <td className="py-2">cadastro com e-mail, gratuito.</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Corretor
                  </th>
                  <td className="py-2">
                    CRECI válido com verificação obrigatória, gratuito no lançamento.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>Não existe perfil de Proprietário na plataforma.</p>
        </Section>

        <Section title="4. Funcionamento das Demandas e Slots">
          <p>
            O Interessado recebe até 5 apresentações simultâneas por demanda. Os slots são liberados
            por recusa do interessado, por 7 dias sem resposta do corretor ou pelo encerramento da
            demanda.
          </p>
          <p>
            O match é automático e considera finalidade, tipo de imóvel, estado, cidade, bairro,
            número de quartos e faixa de preço.
          </p>
        </Section>

        <Section title="5. Comunicações por E-mail para Não Cadastrados">
          <p>
            A plataforma trata contatos extraídos de listas públicas (como a de credenciados da
            CAIXA) para comunicar demandas publicadas. A base legal é o{' '}
            <strong>legítimo interesse</strong> (art. 7º, IX, c/c art. 10 da LGPD).
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>identificação da plataforma na mensagem;</li>
            <li>explicação da origem do dado;</li>
            <li>
              descadastramento imediato em{' '}
              <a className="text-primary underline" href={OPT_OUT_URL}>
                https://appmeulugar.com.br/descadastrar
              </a>
              .
            </li>
          </ul>
        </Section>

        <Section title="6. Obrigações dos Usuários">
          <ul className="list-disc space-y-1 pl-5">
            <li>fornecer informações verídicas;</li>
            <li>não compartilhar credenciais de acesso;</li>
            <li>tratar os demais usuários com respeito;</li>
            <li>Corretores: manter CRECI válido durante o uso da plataforma.</li>
          </ul>
        </Section>

        <Section title="7. Responsabilidades e Limitações">
          <p>
            A plataforma não garante a veracidade das informações, a conclusão de negócio, a
            disponibilidade do serviço ou resultados. A W3 Mobilidade S/A não responde pelo uso
            indevido da plataforma pelos usuários.
          </p>
        </Section>

        <Section title="8. Propriedade Intelectual">
          <p>
            A marca, o logotipo, o design e os algoritmos da plataforma pertencem à W3 Mobilidade
            S/A.
          </p>
        </Section>

        <Section title="9. Modificações dos Termos">
          <p>
            Estes termos podem ser alterados a qualquer tempo, com comunicação prévia mínima de 15
            dias. O uso continuado da plataforma implica aceitação da versão vigente.
          </p>
        </Section>

        <Section title="10. Foro e Legislação">
          <p>
            Aplica-se a legislação brasileira. Fica eleito o foro da comarca da sede da W3
            Mobilidade S/A para dirimir controvérsias.
          </p>
        </Section>

        <p className="text-sm">
          <a className="text-primary underline" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>
        </p>
        <p className="text-sm">
          W3 Mobilidade S/A — CNPJ 55.152.287/0001-67 — AppMeuLugar · appmeulugar.com.br
        </p>
        <p className="text-sm">Versão: Dezembro 2025</p>
        <p className="text-sm">
          <Link className="text-primary underline" to="/privacidade">
            Ver também a Política de Privacidade
          </Link>
        </p>
      </div>
    </div>
  )
}
