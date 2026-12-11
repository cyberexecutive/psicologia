export interface DifferentialItem {
  id: string;
  icon: "brain" | "compass" | "shield" | "heart";
  eyebrow: string;
  title: string;
  summary: string;
  modalTitle: string;
  paragraphs: string[];
  listTitle: string;
  points: string[];
  highlightQuote: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const BRAND = {
  name: "Psicologia Moderna",
  subtitle: "PSICOLOGIA CLÍNICA",
  slogan: "Entenda o que move você",
  eyebrow: "ATENDIMENTO PRESENCIAL E ONLINE",
  heroLine1: "Psicologia clínica para",
  heroLine2Prefix: "entender o que ",
  heroLine2Highlight: "move",
  heroLine2Suffix: " você",
  heroDescription:
    "Escuta clínica qualificada, baseada em evidências e acolhimento individualizado para compreender padrões emocionais, fortalecer a autonomia e cuidar da sua saúde mental com clareza.",
  footerCredit: "by Cyber Executive | Web Solutions",
  vocabulary: {
    services: "Especialidades",
    serviceSingular: "Especialidade",
    appointments: "Consultas",
    appointmentSingular: "Consulta",
    clients: "Pacientes",
    clientSingular: "Paciente",
    aboutSlug: "/sobre",
  },
} as const;

export const DIFFERENTIALS: DifferentialItem[] = [
  {
    id: "escuta-qualificada",
    icon: "brain",
    eyebrow: "Escuta Qualificada",
    title: "Escuta Qualificada",
    summary:
      "Acolhimento sem julgamentos com olhar técnico aprofundado sobre sua história e seus processos emocionais.",
    modalTitle: "Um espaço seguro para compreender o que você sente e vive",
    paragraphs: [
      "Na Psicologia Moderna, cada sessão é conduzida como um encontro estruturado de escuta ativa, rigor ético e sensibilidade clínica. Mais do que aliviar sintomas pontuais, buscamos compreender a origem dos padrões que influenciam suas decisões, relações e bem-estar.",
      "O acompanhamento respeita sua singularidade, seu momento de vida e a forma como você constrói sentido diante dos desafios cotidianos.",
    ],
    listTitle: "O que sustenta esse acompanhamento",
    points: [
      "Ambiente acolhedor, reservado e livre de julgamentos",
      "Análise cuidadosa de padrões emocionais, cognitivos e relacionais",
      "Devolutivas claras e diálogo transparente ao longo do processo",
      "Atenção contínua ao equilíbrio emocional e à autonomia pessoal",
    ],
    highlightQuote:
      "Compreender o que move suas emoções é o primeiro passo para transformar sua relação consigo e com o mundo.",
  },
  {
    id: "ciencia-e-evidencias",
    icon: "compass",
    eyebrow: "Ciência e Evidências",
    title: "Ciência e Evidências",
    summary:
      "Prática clínica atualizada, fundamentada em métodos científicos e adaptada aos objetivos de cada paciente.",
    modalTitle: "Rigor científico aliado à sensibilidade no cuidado clínico",
    paragraphs: [
      "Nosso trabalho parte de referenciais consolidados da psicologia clínica contemporânea, integrando avaliação criteriosa, clareza de objetivos e acompanhamento contínuo da evolução terapêutica.",
      "Cada plano de acompanhamento é construído de maneira colaborativa, garantindo que as intervenções façam sentido prático na sua rotina sem perder a profundidade humana do processo.",
    ],
    listTitle: "Como aplicamos esse método na prática",
    points: [
      "Planejamento terapêutico claro e alinhado às suas demandas reais",
      "Recursos baseados em evidências da psicologia clínica contemporânea",
      "Acompanhamento gradual de avanços, metas e novos desafios",
      "Atualização técnica constante e compromisso com boas práticas",
    ],
    highlightQuote:
      "A ciência oferece direção e segurança; a escuta humana transforma conhecimento em cuidado real.",
  },
  {
    id: "sigilo-e-etica",
    icon: "shield",
    eyebrow: "Sigilo e Ética Clínica",
    title: "Sigilo e Ética Clínica",
    summary:
      "Confidencialidade absoluta, postura ética rigorosa e proteção integral dos seus dados em conformidade com a LGPD.",
    modalTitle: "Confidencialidade e proteção em todas as etapas do atendimento",
    paragraphs: [
      "A confiança é o alicerce de qualquer processo psicoterapêutico. Por isso, todos os atendimentos seguem rigorosamente o sigilo profissional previsto no Código de Ética do Psicólogo, tanto nas sessões presenciais quanto nas consultas online.",
      "Nossa plataforma de agendamento e gestão adota controles rígidos de acesso, coleta mínima de informações e criptografia de ponta a ponta para resguardar sua privacidade.",
    ],
    listTitle: "Garantias de segurança e privacidade",
    points: [
      "Sigilo profissional rigoroso em atendimentos presenciais e online",
      "Dados de agendamento protegidos com acesso restrito à gestão",
      "Conformidade integral com a Lei Geral de Proteção de Dados (LGPD)",
      "Transparência sobre coleta, finalidade e exclusão de registros",
    ],
    highlightQuote:
      "Cuidar da saúde mental começa por garantir um espaço onde sua história é tratada com absoluto respeito.",
  },
  {
    id: "cuidado-no-seu-ritmo",
    icon: "heart",
    eyebrow: "Cuidado no Seu Ritmo",
    title: "Cuidado no Seu Ritmo",
    summary:
      "Atendimento presencial e online com agendamento transparente, pensado para acompanhar sua rotina com constância.",
    modalTitle: "Flexibilidade com constância para sustentar sua evolução",
    paragraphs: [
      "Sabemos que manter o cuidado com a saúde mental exige praticidade e previsibilidade. Por isso, estruturamos o agendamento online de forma simples, clara e integrada à agenda real de disponibilidade.",
      "Seja no consultório ou por teleatendimento, o processo é planejado para respeitar o seu tempo, promovendo continuidade terapêutica sem pressa e sem fórmulas prontas.",
    ],
    listTitle: "Benefícios para a sua jornada",
    points: [
      "Escolha prática de especialidade, data e horário disponível online",
      "Modalidades presenciais e online com o mesmo padrão de qualidade",
      "Ritmo terapêutico personalizado conforme a evolução das sessões",
      "Comunicação clara sobre horários, confirmações e remarcações",
    ],
    highlightQuote:
      "Todo processo verdadeiro de autoconhecimento acontece com constância, presença e respeito ao próprio tempo.",
  },
];

export const ABOUT_PILLARS = [
  {
    title: "Clareza Terapêutica",
    description:
      "Condução transparente das sessões para que você compreenda o percurso clínico e participe ativamente do seu desenvolvimento.",
  },
  {
    title: "Profundidade e Ética",
    description:
      "Compromisso permanente com o sigilo profissional, a atualização científica e o respeito absoluto à singularidade de cada pessoa.",
  },
  {
    title: "Autonomia Emocional",
    description:
      "Foco na construção de repertório emocional sólido para lidar com escolhas, vínculos e transições de forma consciente.",
  },
] as const;

export const ABOUT_CHECKLIST = [
  "Acolhimento inicial estruturado para compreender sua demanda e objetivos",
  "Sessões com duração definida e agenda sem sobreposição de horários",
  "Atendimento presencial e online com confidencialidade e padrão técnico",
  "Acompanhamento contínuo com foco em autoconhecimento e bem-estar duradouro",
] as const;

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "como-agendar",
    question: "Como funciona o agendamento online de consultas?",
    answer:
      "Acesse a página de Agendamento, entre com sua conta (Google, Microsoft, Apple ou e-mail e senha), escolha a especialidade desejada, selecione a data e um dos horários livres em tempo real e confirme a solicitação. A agenda bloqueia automaticamente conflitos de horário.",
  },
  {
    id: "por-que-login",
    question: "Por que é necessário fazer login para agendar?",
    answer:
      "A autenticação garante a veracidade da solicitação, protege a agenda contra reservas automatizadas indevidas e permite associar seus dados de contato com segurança e conformidade à LGPD.",
  },
  {
    id: "remarcacao-cancelamento",
    question: "Como solicitar remarcação ou cancelamento de uma sessão?",
    answer:
      "Caso precise remarcar ou cancelar, entre em contato pelos canais oficiais exibidos na página de Contato com antecedência, para que o horário seja ajustado na agenda de atendimento.",
  },
  {
    id: "sigilo-dados",
    question: "Minhas informações pessoais ficam protegidas?",
    answer:
      "Sim. Coletamos apenas os dados mínimos necessários para realizar o agendamento e a comunicação sobre a consulta. Os registros ficam armazenados em ambiente com controle de acesso restrito e política de segurança fechada no banco de dados.",
  },
];

export const LGPD_SECTIONS = [
  {
    title: "1. Controlador e Finalidade",
    body: "A Psicologia Moderna trata dados pessoais em conformidade com a Lei nº 13.709/2018 (Lei Geral de Proteção de Dados Pessoais — LGPD), exclusivamente para viabilizar o agendamento de consultas, o contato com o paciente e a gestão administrativa dos atendimentos.",
  },
  {
    title: "2. Coleta Mínima de Dados",
    body: "São coletados apenas os dados estritamente necessários fornecidos pelo titular no agendamento ou cadastro: nome completo, e-mail, telefone/WhatsApp e, quando aplicável no cadastro clínico administrativo, data de nascimento.",
  },
  {
    title: "3. Segurança e Armazenamento",
    body: "O banco de dados opera com Row Level Security (RLS) restrito sem exposição pública de dados cadastrais ou financeiros. O acesso administrativo exige autenticação verificada em servidor e autorização explícita de gestor.",
  },
  {
    title: "4. Direitos do Titular",
    body: "Você pode solicitar, a qualquer momento, confirmação da existência de tratamento, acesso, correção de dados incompletos ou desatualizados, bem como eliminação dos dados pessoais tratados mediante consentimento, pelos canais oficiais disponíveis na página de Contato.",
  },
] as const;
