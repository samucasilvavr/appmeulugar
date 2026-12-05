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

function Highlight({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border bg-muted/40 p-4">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </div>
  )
}

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-2 text-2xl font-bold">
        Termos de Uso — AppMeuLugar — Plataforma de Conexão Imobiliária
      </h1>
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
            O AppMeuLugar (appmeulugar.com.br) é uma plataforma tecnológica operada pela W3
            Mobilidade S/A, inscrita no CNPJ nº 55.152.287/0001-67, com sede no Brasil.
          </p>
          <p>
            O AppMeuLugar é uma plataforma de intermediação tecnológica que conecta pessoas
            interessadas em imóveis (Interessados) com corretores habilitados pelo CRECI
            (Corretores). A plataforma não atua como imobiliária, não vende imóveis e não representa
            nenhuma das partes em negociações.
          </p>
          <Highlight title="Modelo invertido">
            <p>
              A plataforma opera no modelo demanda-first: o Interessado publica o que procura, e os
              Corretores respondem com apresentações de imóveis compatíveis. Não existem anúncios de
              imóveis na plataforma — apenas manifestações de interesse de quem quer comprar ou
              alugar.
            </p>
          </Highlight>
          <p>
            O AppMeuLugar não é parte das negociações realizadas entre Interessados e Corretores,
            não presta serviços de corretagem, não garante a conclusão de negócios e não responde
            por transações realizadas fora da plataforma.
          </p>
        </Section>

        <Section title="2. Autonomia na Comunicação">
          <p>
            A plataforma respeita integralmente a autonomia de Interessados e Corretores na condução
            de suas comunicações. O AppMeuLugar não monitora, não filtra e não interfere no conteúdo
            das mensagens trocadas entre as partes dentro da plataforma, salvo em casos de denúncia
            de abuso ou violação destes Termos.
          </p>
          <p>
            Os dados de contato (telefone, e-mail) dos usuários não são revelados automaticamente
            pela plataforma. A comunicação inicial ocorre dentro do ambiente da plataforma. O
            compartilhamento de dados pessoais entre partes é uma decisão exclusiva de cada usuário,
            exercida voluntariamente durante a conversa.
          </p>
          <p>O AppMeuLugar não se responsabiliza por:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Acordos realizados fora da plataforma;</li>
            <li>Informações fornecidas diretamente entre usuários;</li>
            <li>Negociações que não utilizem os canais da plataforma.</li>
          </ul>
        </Section>

        <Section title="3. Perfis de Usuário">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Perfil
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Requisito
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Funcionalidade
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Custo
                  </th>
                </tr>
              </thead>
              <tbody className="align-top">
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Interessado
                  </th>
                  <td className="py-2 pr-4">Cadastro com e-mail ou Google</td>
                  <td className="py-2 pr-4">Publicar manifestações de interesse em imóveis</td>
                  <td className="py-2">Gratuito</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Corretor
                  </th>
                  <td className="py-2 pr-4">CRECI válido (verificação obrigatória)</td>
                  <td className="py-2 pr-4">Visualizar demandas e enviar apresentações</td>
                  <td className="py-2">Gratuito no lançamento</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Não existe perfil de Proprietário. Proprietários que desejam anunciar imóveis devem
            fazê-lo por meio de um Corretor habilitado.
          </p>
        </Section>

        <Section title="4. Funcionamento das Demandas e Slots">
          <p>
            Cada manifestação de interesse publicada por um Interessado aceita até 5 apresentações
            simultâneas de Corretores diferentes. Os slots disponíveis são liberados quando:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>O Interessado recusa uma apresentação;</li>
            <li>Passam-se 7 dias corridos sem resposta do Interessado;</li>
            <li>O Interessado encerra a demanda.</li>
          </ul>
          <p>
            O sistema realiza match automático entre demandas e portfólios de imóveis com base em
            finalidade, tipo de imóvel, estado, cidade, bairro, número de quartos e faixa de preço.
          </p>
        </Section>

        <Section title="5. Comunicações por E-mail para Não Cadastrados">
          <p>
            O AppMeuLugar poderá enviar comunicações informativas a profissionais de corretagem não
            cadastrados na plataforma, identificados em fontes públicas de informações profissionais
            (cadastros institucionais, diretórios profissionais, sites empresariais e outras fontes
            públicas legítimas), com o objetivo de informá-los sobre oportunidades de demanda
            compatíveis com seu perfil de atuação.
          </p>
          <Highlight title="Base Legal (LGPD)">
            <p>
              Essas comunicações são realizadas com base no legítimo interesse (art. 7º, IX c/c art.
              10 da Lei nº 13.709/2018 — LGPD), considerando que: (i) os dados utilizados são
              públicos; (ii) há correlação direta entre a atividade profissional do destinatário e o
              conteúdo da mensagem; e (iii) o envio respeita as expectativas razoáveis de um
              profissional da área.
            </p>
          </Highlight>
          <p>Toda comunicação enviada a não cadastrados:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Identifica claramente a plataforma AppMeuLugar e sua operadora;</li>
            <li>Explica como o endereço foi obtido;</li>
            <li>Inclui mecanismo de descadastramento com efeito imediato;</li>
            <li>Não pressiona ou engana o destinatário sobre o conteúdo.</li>
          </ul>
          <p>
            O descadastramento pode ser realizado a qualquer momento em:{' '}
            <a className="text-primary underline" href={OPT_OUT_URL}>
              https://appmeulugar.com.br/descadastrar
            </a>
          </p>
        </Section>

        <Section title="6. Obrigações dos Usuários">
          <ul className="list-disc space-y-1 pl-5">
            <li>Fornecer informações verídicas e atualizadas no cadastro;</li>
            <li>Não utilizar a plataforma para fins ilícitos ou contrários a estes Termos;</li>
            <li>Não compartilhar credenciais de acesso com terceiros;</li>
            <li>Respeitar outros usuários e manter comunicação respeitosa;</li>
            <li>Não publicar conteúdo falso, enganoso ou que viole direitos de terceiros;</li>
            <li>
              Corretores: manter registro CRECI válido durante toda a utilização da plataforma.
            </li>
          </ul>
        </Section>

        <Section title="7. Responsabilidades e Limitações">
          <p>O AppMeuLugar não garante:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>A veracidade das informações prestadas pelos usuários;</li>
            <li>A conclusão de qualquer negociação iniciada na plataforma;</li>
            <li>A disponibilidade ininterrupta dos serviços;</li>
            <li>Resultados específicos decorrentes do uso da plataforma.</li>
          </ul>
          <p>
            A W3 Mobilidade S/A não responde por danos decorrentes do uso indevido da plataforma, de
            negociações realizadas entre usuários, ou de informações incorretas fornecidas por
            terceiros.
          </p>
        </Section>

        <Section title="8. Propriedade Intelectual">
          <p>
            A marca AppMeuLugar, o logotipo, o design da plataforma, os algoritmos e todos os
            conteúdos desenvolvidos pela W3 Mobilidade S/A são de sua propriedade exclusiva,
            protegida pela legislação de propriedade intelectual aplicável. É vedada qualquer
            reprodução, distribuição ou uso não autorizado.
          </p>
        </Section>

        <Section title="9. Modificações dos Termos">
          <p>
            A W3 Mobilidade S/A reserva-se o direito de alterar estes Termos a qualquer tempo,
            mediante comunicação prévia aos usuários cadastrados com antecedência mínima de 15 dias.
            O uso continuado da plataforma após a vigência das alterações implica aceitação dos
            novos Termos.
          </p>
        </Section>

        <Section title="10. Foro e Legislação">
          <p>
            Estes Termos são regidos pela legislação brasileira. As partes elegem o foro da comarca
            da sede da W3 Mobilidade S/A para dirimir eventuais conflitos, com renúncia a qualquer
            outro, por mais privilegiado que seja.
          </p>
        </Section>

        <p className="text-sm font-semibold text-foreground">
          Contato — Para dúvidas sobre estes Termos:{' '}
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
