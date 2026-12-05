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

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-2 text-2xl font-bold">
        Política de Privacidade — AppMeuLugar — Tratamento de Dados Pessoais
      </h1>
      <p className="mb-1 text-sm text-muted-foreground">Última atualização: Dezembro de 2025.</p>
      <p className="mb-1 text-sm text-muted-foreground">
        Controladora: <strong>W3 Mobilidade S/A</strong>.
      </p>
      <p className="mb-8 text-sm text-muted-foreground">
        CNPJ: <strong>55.152.287/0001-67</strong>.
      </p>

      <div className="space-y-6">
        <Section title="1. Identificação da Controladora">
          <p>
            A W3 Mobilidade S/A, inscrita no CNPJ nº 55.152.287/0001-67, responsável pela operação
            da plataforma AppMeuLugar, atua como controladora dos dados pessoais coletados e
            tratados no âmbito desta plataforma, nos termos da Lei nº 13.709/2018 (LGPD).
          </p>
          <Highlight title="Encarregado de Dados (DPO)">
            <p>
              Para exercer seus direitos ou esclarecer dúvidas sobre o tratamento de dados:{' '}
              <a className="text-primary underline" href={`mailto:${CONTACT}`}>
                {CONTACT}
              </a>
            </p>
          </Highlight>
        </Section>

        <Section title="2. Dados Coletados">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Categoria
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Dados
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Finalidade
                  </th>
                </tr>
              </thead>
              <tbody className="align-top">
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Cadastro
                  </th>
                  <td className="py-2 pr-4">Nome, e-mail, telefone (opcional)</td>
                  <td className="py-2">Criação e gestão de conta</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Profissional
                  </th>
                  <td className="py-2 pr-4">CRECI, dados de atuação regional</td>
                  <td className="py-2">Verificação de habilitação (Corretores)</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Preferências
                  </th>
                  <td className="py-2 pr-4">Tipo de imóvel, localização, faixa de preço</td>
                  <td className="py-2">Match e recomendações</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Uso
                  </th>
                  <td className="py-2 pr-4">Logs de acesso, interações na plataforma</td>
                  <td className="py-2">Segurança e melhoria do serviço</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Fontes públicas
                  </th>
                  <td className="py-2 pr-4">Nome e e-mail profissional de corretores</td>
                  <td className="py-2">Comunicação sobre demandas (legítimo interesse)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="3. Privacidade e Proteção dos Contatos">
          <p>
            O AppMeuLugar adota o princípio de <strong>privacidade por padrão</strong> no que se
            refere aos dados de contato dos usuários.
          </p>
          <Highlight title="Regra fundamental">
            <p>
              Nenhum dado de contato (telefone, e-mail, endereço) é revelado automaticamente pela
              plataforma a outros usuários. A comunicação entre Interessados e Corretores ocorre
              dentro do ambiente seguro da plataforma até que as próprias partes decidam
              compartilhar suas informações voluntariamente.
            </p>
          </Highlight>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Interessados:</strong> seus dados pessoais não são exibidos a Corretores sem
              autorização explícita;
            </li>
            <li>
              <strong>Corretores:</strong> seus dados de contato não são compartilhados com
              Interessados automaticamente;
            </li>
            <li>
              <strong>Ambos:</strong> decisão de compartilhar dados diretos é exclusiva do usuário,
              exercida voluntariamente na conversa.
            </li>
          </ul>
        </Section>

        <Section title="4. Tratamento de Contatos de Fontes Públicas">
          <p>
            O AppMeuLugar poderá utilizar dados de contato profissional de corretores de imóveis e
            imobiliárias disponibilizados publicamente em cadastros institucionais, diretórios
            profissionais, sites empresariais e outras fontes públicas legítimas, para enviar
            comunicações informativas sobre demandas publicadas na plataforma.
          </p>
          <p>
            Esses contatos são inseridos exclusivamente pela administração da plataforma, com a
            finalidade de comunicar a publicação de novos interesses imobiliários. As notificações
            possuem caráter informativo e genérico, sem divulgação de nome, telefone, e-mail ou
            outros dados pessoais dos Interessados. A inclusão nessa base de contatos não implica
            criação automática de conta, contratação de serviços ou estabelecimento de vínculo
            comercial com o AppMeuLugar. O cadastro na plataforma será realizado voluntariamente
            pelo próprio profissional.
          </p>
          <Highlight title="Base legal">
            <p>Legítimo interesse (art. 7º, IX c/c art. 10, LGPD), fundamentado em:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Dados de origem pública, disponibilizados em contexto profissional;</li>
              <li>
                Correlação direta entre a atividade do destinatário (corretagem imobiliária) e o
                conteúdo da comunicação (demandas de clientes);
              </li>
              <li>
                Razoabilidade das expectativas do profissional quanto a receber oportunidades de
                negócio em sua área de atuação;
              </li>
              <li>
                Ausência de impacto desproporcional sobre os interesses ou direitos dos
                destinatários.
              </li>
            </ul>
          </Highlight>
          <Highlight title="Garantias operacionais">
            <ul className="list-disc space-y-1 pl-5">
              <li>Dados não são inseridos automaticamente em nenhuma base ativa da plataforma;</li>
              <li>Não são criadas contas sem o consentimento expresso do profissional;</li>
              <li>Não são compartilhados com Interessados ou terceiros;</li>
              <li>
                São utilizados exclusivamente para comunicações informativas sobre oportunidades
                pertinentes;
              </li>
              <li>O descadastramento é imediato e definitivo.</li>
            </ul>
          </Highlight>
        </Section>

        <Section title="5. Exemplo de Comunicação a Não Cadastrados">
          <p>Profissionais não cadastrados podem receber comunicações com o seguinte formato:</p>
          <div className="rounded-md border bg-muted/40 p-4 text-sm leading-relaxed">
            <p>
              <strong>De:</strong> {CONTACT}
              <br />
              <strong>Assunto:</strong> Oportunidade de negócio na sua região — AppMeuLugar
            </p>
            <div className="mt-3 space-y-2 border-t pt-3">
              <p>Olá,</p>
              <p>
                Encontramos seu contato profissional em fontes públicas de informações do setor
                imobiliário e gostaríamos de compartilhar uma oportunidade em sua área de atuação.
              </p>
              <p>
                Um cliente está procurando um imóvel residencial de 3 quartos na região de
                [Cidade/Bairro], com orçamento entre R$ [X] e R$ [Y].
              </p>
              <p>
                Se você tem imóveis com esse perfil em carteira, o AppMeuLugar pode conectar você
                diretamente a esse cliente — sem intermediários, sem mensalidades.
              </p>
              <p>
                Acesse appmeulugar.com.br para conhecer a plataforma e cadastrar-se gratuitamente.
              </p>
              <p>
                Você recebeu esta notificação porque seu contato profissional está disponível em
                fontes públicas de informações profissionais. Caso não deseje receber novas
                notificações, acesse:{' '}
                <a className="text-primary underline" href={OPT_OUT_URL}>
                  https://appmeulugar.com.br/descadastrar
                </a>
              </p>
              <p>
                Atenciosamente,
                <br />
                Equipe AppMeuLugar
                <br />
                W3 Mobilidade S/A — CNPJ 55.152.287/0001-67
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
                    Tratamento
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Base Legal
                  </th>
                </tr>
              </thead>
              <tbody className="align-top">
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Criação e gestão de conta
                  </th>
                  <td className="py-2">Execução de contrato (art. 7º, V)</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Match entre demandas e portfólios
                  </th>
                  <td className="py-2">Execução de contrato (art. 7º, V)</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Comunicações a não cadastrados
                  </th>
                  <td className="py-2">Legítimo interesse (art. 7º, IX c/c art. 10)</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Notificações sobre oportunidades
                  </th>
                  <td className="py-2">Consentimento (art. 7º, I) ou legítimo interesse</td>
                </tr>
                <tr className="border-b">
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Segurança e logs de acesso
                  </th>
                  <td className="py-2">Legítimo interesse / cumprimento de obrigação legal</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-foreground">
                    Melhoria e desenvolvimento da plataforma
                  </th>
                  <td className="py-2">Legítimo interesse (art. 7º, IX)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="7. Compartilhamento de Dados">
          <p>
            Os dados dos usuários não são vendidos ou comercializados. Podemos compartilhar dados
            com:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Prestadores de serviço (infraestrutura, e-mail, analytics) sob obrigação contratual de
              confidencialidade;
            </li>
            <li>Autoridades competentes, quando exigido por lei ou ordem judicial;</li>
            <li>
              Outros usuários, somente na medida necessária ao funcionamento da plataforma (ex.:
              exibição do nome do Corretor ao Interessado após aceite mútuo).
            </li>
          </ul>
        </Section>

        <Section title="8. Retenção de Dados">
          <p>
            Os dados são mantidos pelo tempo necessário à prestação dos serviços e ao cumprimento de
            obrigações legais. Após o encerramento da conta, dados pessoais são excluídos ou
            anonimizados, salvo:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Quando exigida a retenção por obrigação legal ou regulatória;</li>
            <li>Para defesa em processos judiciais ou administrativos;</li>
            <li>Dados anonimizados utilizados para fins estatísticos.</li>
          </ul>
        </Section>

        <Section title="9. Direitos dos Titulares">
          <p>Nos termos da LGPD (art. 18), você tem direito a:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Confirmação da existência de tratamento;</li>
            <li>Acesso aos seus dados;</li>
            <li>Correção de dados incompletos, inexatos ou desatualizados;</li>
            <li>Anonimização, bloqueio ou eliminação de dados desnecessários ou excessivos;</li>
            <li>Portabilidade dos dados a outro fornecedor;</li>
            <li>Eliminação dos dados tratados com base em consentimento;</li>
            <li>Oposição ao tratamento baseado em legítimo interesse;</li>
            <li>Revogação do consentimento a qualquer momento.</li>
          </ul>
          <p>
            Para exercer seus direitos:{' '}
            <a className="text-primary underline" href={`mailto:${CONTACT}`}>
              {CONTACT}
            </a>
          </p>
          <p>
            Para descadastramento de comunicações:{' '}
            <a className="text-primary underline" href={OPT_OUT_URL}>
              https://appmeulugar.com.br/descadastrar
            </a>
          </p>
        </Section>

        <Section title="10. Segurança">
          <p>
            Adotamos medidas técnicas e organizacionais adequadas para proteger os dados pessoais
            contra acesso não autorizado, perda, destruição ou alteração, incluindo:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Criptografia de dados em trânsito (TLS/HTTPS);</li>
            <li>Controle de acesso por função (RBAC);</li>
            <li>Monitoramento de segurança e logs de auditoria;</li>
            <li>Revisões periódicas de segurança.</li>
          </ul>
        </Section>

        <Section title="11. Cookies e Rastreamento">
          <p>
            Utilizamos cookies essenciais ao funcionamento da plataforma e, com seu consentimento,
            cookies analíticos para melhoria do serviço. Você pode gerenciar suas preferências de
            cookies nas configurações da plataforma.
          </p>
        </Section>

        <Section title="12. Alterações desta Política">
          <p>
            Esta Política poderá ser atualizada periodicamente. Usuários cadastrados serão
            notificados sobre alterações relevantes com antecedência mínima de 15 dias. A versão
            vigente estará sempre disponível em appmeulugar.com.br/privacidade.
          </p>
        </Section>

        <p className="text-sm font-semibold text-foreground">Contato — W3 Mobilidade S/A</p>
        <p className="text-sm">
          Para exercer direitos, esclarecer dúvidas ou realizar solicitações:{' '}
          <a className="text-primary underline" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>
        </p>
        <p className="text-sm">
          Descadastramento de comunicações:{' '}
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
