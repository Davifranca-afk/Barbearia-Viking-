# Barbearia Vikings: como colocar no ar

## 1. Banco de dados (Supabase, plano grátis)
1. Crie a conta e um projeto em supabase.com (região São Paulo).
2. Em **SQL Editor**, cole todo o `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication > Users > Add user**, crie o e-mail e a senha do dono (marque "Auto Confirm").
4. No SQL Editor, rode (trocando o e-mail):
   `insert into admins select id from auth.users where email = 'SEU_EMAIL';`
5. Desative novos cadastros em **Authentication** (opção "Allow new users to sign up").
6. Copie a URL do projeto e a chave **anon/publishable** para o `config.js`.
   Nunca use a chave `service_role` / `secret` no site.

## 2. Publicar (GitHub Pages, grátis)
1. Crie um repositório no GitHub e envie todos os arquivos (o `index.html` fica na raiz).
2. **Settings > Pages > Deploy from a branch > main / (root)**.
3. Abra o endereço gerado. O painel fica em `/admin.html`.

O GitHub Pages entrega só as telas. Banco, login e regras rodam no Supabase.

## 3. Primeira configuração (no painel, aba Horários)
- Número do WhatsApp da barbearia.
- Dias, horários e almoço. Todos os dias começam **fechados**.
- Folgas e feriados: aba Bloqueios.

## Teste depois de publicar
Faça um agendamento, confira que o horário fica riscado em outro celular, cancele no painel e veja o horário voltar.

## Limitações
- WhatsApp: abre com a mensagem pronta, mas **o cliente precisa tocar em Enviar**. Envio automático exige a API oficial do WhatsApp Business (Meta).
- O aviso no painel só funciona com o painel aberto, e alguns celulares não mostram a notificação. A agenda é a fonte oficial.
- A agenda considera **um profissional** (um atendimento por vez).
- Vários serviços somam as durações e os preços.
- Pacotes são contratados pelo WhatsApp; o sistema não controla saldo de cortes nem validade.
- O telefone do cliente não é verificado. Há limite de 3 agendamentos futuros por telefone, que não impede trotes com números diferentes.
- A disponibilidade se atualiza a cada 10 segundos.
- Projetos grátis do Supabase podem ser pausados após um período sem uso; confira as regras do plano.
