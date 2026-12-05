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

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-2 text-2xl font-bold">AppMeuLugar — Tratamento de Dados Pessoais</h1>
      <p className="mb-1 text-sm text-muted-foreground">Última atualização: Dezembro de 2025.</p>
      <p className="mb-1 text-sm text-muted-foreground">
        Controladora: <strong>W3 Mobilidade S/A</strong>.
      </p>
      <p className="mb-1 text-sm text-muted-foreground">
        CNPJ: <strong>55.152.287/0001-67</strong>.
      </p>
      <p className="mb-8 text-sm text-muted-foreground">
        Encarregado (DPO):{' '}
        <a className="text-primary underline" href={`mailto:${CONTACT}`}>
          {CONTACT}
        </a>
        .
      </p>

      <div className="space-y-6">
        <Section title="1. Identificação da Controladora">
          <p>
            Esta Política de Privacidade descreve como a <strong>W3 Mobilidade S/A</strong>, pessoa
            jurídica de direito privado inscrita no CNPJ sob o nº{' '}
            <strong>55.152.287/0001-67</strong>, responsável pela operação da plataforma AppMeuLugar
            (appmeulugar.com.br), trata dados pessoais, em conformidade com a Lei nº 13.709/2018 —
            LGPD.
          </p>
          <p>
            O Encarregado (DPO) do tratamento de dados pode ser contatado em{' '}
            <a className="text-primary underline" href={`mailto:${CONTACT}`}>
              {CONTACT}
            </a>
            .
          </p>
        </Section>

        <Section title="2. Dados Coletados">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Categoria
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Dados
                  </th>
                </tr>
              </thead>
              <tbody className="align-top">
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Cadastro
                  </th>
                  <td className="py-2">nome, e-mail, telefone (opcional).</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Profissional
                  </th>
                  <td className="py-2">CRECI e atuação regional.</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Preferências
                  </th>
                  <td className="py-2">tipo de imóvel, localização, faixa de preço.</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Uso
                  </th>
                  <td className="py-2">logs de acesso.</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Listas públicas
                  </th>
                  <td className="py-2">nome e e-mail profissional de corretores.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="3. Privacidade e Proteção dos Contatos">
          <p>
            O AppMeuLugar adota <strong>privacidade por padrão</strong>: nenhum dado de contato é
            revelado automaticamente a outro usuário. Isso vale tanto para Interessados quanto para
            Corretores — o compartilhamento de dados de contato só acontece na medida do
            funcionamento da plataforma e das escolhas de cada usuário.
          </p>
        </Section>

        <Section title="4. Tratamento de Listas de Contatos Públicos">
          <p>
            A plataforma trata contatos extraídos de listas públicas de corretores (por exemplo, as
            relações de credenciados da CAIXA e os quadros do CRECI). O tratamento desse dados tem
            como base legal o <strong>legítimo interesse</strong> (art. 7º, IX, c/c art. 10 da
            LGPD), limitado a comunicações informativas sobre demandas publicadas na plataforma.
          </p>
          <p>Garantias associadas a esse tratamento:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>sem base ativa automática — os envios são pontuais e informativos;</li>
            <li>sem criação de contas sem consentimento do titular;</li>
            <li>dados não compartilhados com terceiros;</li>
            <li>uso exclusivo para comunicações informativas da plataforma;</li>
            <li>
              descadastramento imediato e definitivo em{' '}
              <a className="text-primary underline" href={OPT_OUT_URL}>
                https://appmeulugar.com.br/descadastrar
              </a>
              .
            </li>
          </ul>
        </Section>

        <Section title="5. Exemplo de Comunicação a Não Cadastrados">
          <p>Exemplo de mensagem enviada a contatos de listas públicas:</p>
          <div className="rounded-md border bg-muted/40 p-4 text-sm leading-relaxed">
            <p>
              <strong>De:</strong> {CONTACT}
              <br />
              <strong>Assunto:</strong> Oportunidade de negócio na sua região — AppMeuLugar
            </p>
            <div className="mt-3 space-y-2 border-t pt-3">
              <p>Olá, tudo bem?</p>
              <p>
                Você foi localizado na lista de credenciados da CAIXA da sua região. Um novo
                interesse foi publicado no AppMeuLugar: um interessado procura um imóvel compatível
                com a sua atuação, informando tipo de imóvel, localização, número de quartos e faixa
                de preço.
              </p>
              <p>
                Se essa demanda fizer sentido para você, cadastre-se gratuitamente na plataforma
                para responder ao interessado com uma apresentação.
              </p>
              <p>
                Não quer mais receber estas mensagens? Descadastre-se em{' '}
                <a className="text-primary underline" href={OPT_OUT_URL}>
                  https://appmeulugar.com.br/descadastrar
                </a>
                .
              </p>
              <p>
                Equipe AppMeuLugar
                <br />
                W3 Mobilidade S/A
              </p>
            </div>
          </div>
        </Section>

        <Section title="6. Bases Legais para Tratamento">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Finalidade
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Base legal
                  </th>
                </tr>
              </thead>
              <tbody className="align-top">
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Conta
                  </th>
                  <td className="py-2">execução de contrato (art. 7º, V).</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Match
                  </th>
                  <td className="py-2">execução de contrato.</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Comunicações a não cadastrados
                  </th>
                  <td className="py-2">legítimo interesse.</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Notificações
                  </th>
                  <td className="py-2">consentimento ou legítimo interesse.</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Segurança/logs
                  </th>
                  <td className="py-2">legítimo interesse / obrigação legal.</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Melhoria
                  </th>
                  <td className="py-2">legítimo interesse.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="7. Compartilhamento de Dados">
          <ul className="list-disc space-y-1 pl-5">
            <li>seus dados não são vendidos;</li>
            <li>prestadores de serviço atuam sob dever de confidencialidade;</li>
            <li>autoridades podem receber dados quando exigido por lei;</li>
            <li>
              outros usuários recebem dados apenas na medida do funcionamento da plataforma (por
              exemplo, quando o contato é compartilhado).
            </li>
          </ul>
        </Section>

        <Section title="8. Retenção de Dados">
          <p>
            Os dados pessoais são mantidos pelo tempo necessário às finalidades do tratamento. Após
            o encerramento da conta, os dados são excluídos ou anonimizados, respeitadas as exceções
            legais de conservação e os dados estatísticos agregados.
          </p>
        </Section>

        <Section title="9. Direitos dos Titulares">
          <p>
            Nos termos do art. 18 da LGPD, o titular pode, a qualquer momento: confirmar a
            existência de tratamento; acessar seus dados; corrigir dados incompletos, inexatos ou
            desatualizados; pedir a anonimização, bloqueio ou eliminação de dados desnecessários ou
            tratados em desacordo com a lei; pedir a portabilidade; pedir a eliminação de dados
            tratados com base em consentimento; opor-se ao tratamento; e revogar o consentimento.
          </p>
          <p>
            O exercício desses direitos se dá pelo e-mail{' '}
            <a className="text-primary underline" href={`mailto:${CONTACT}`}>
              {CONTACT}
            </a>
            . O descadastramento das comunicações é imediato e definitivo em{' '}
            <a className="text-primary underline" href={OPT_OUT_URL}>
              https://appmeulugar.com.br/descadastrar
            </a>
            .
          </p>
        </Section>

        <Section title="10. Segurança">
          <p>
            A plataforma adota medidas técnicas e administrativas de proteção de dados, incluindo
            criptografia em trânsito (TLS/HTTPS), controle de acesso por perfil (RBAC),
            monitoramento contínuo e revisões periódicas de segurança.
          </p>
        </Section>

        <Section title="11. Cookies e Rastreamento">
          <p>
            Utilizamos cookies essenciais ao funcionamento da plataforma e, mediante consentimento,
            cookies analíticos para medir o uso do serviço. Você pode gerenciar cookies nas
            configurações do seu navegador.
          </p>
        </Section>

        <Section title="12. Alterações desta Política">
          <p>
            Esta política pode ser alterada a qualquer tempo, com notificação aos usuários com pelo
            menos 15 dias de antecedência. A versão vigente está sempre disponível em
            appmeulugar.com.br/privacidade.
          </p>
        </Section>

        <p className="text-sm">
          <a className="text-primary underline" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>{' '}
          · Descadastro:{' '}
          <a className="text-primary underline" href={OPT_OUT_URL}>
            appmeulugar.com.br/descadastrar
          </a>
        </p>
        <p className="text-sm">
          W3 Mobilidade S/A — CNPJ 55.152.287/0001-67 — AppMeuLugar · appmeulugar.com.br
        </p>
        <p className="text-sm">Versão: Dezembro 2025</p>
        <p className="text-sm">
          <Link className="text-primary underline" to="/termos">
            Ver também os Termos de Uso
          </Link>
        </p>
      </div>
    </div>
  )
}
