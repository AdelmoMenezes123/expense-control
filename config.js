// Configuração pública do Supabase.
// A publishable key pode ficar no navegador: o acesso aos dados é
// controlado pelas políticas de Row Level Security em supabase/schema.sql.
// Nunca coloque a secret key (sb_secret_...) ou a senha do banco aqui.
window.EXPENSE_CONTROL_CONFIG = {
  supabaseUrl: "https://hcwhunvmafpfzkeuhygo.supabase.co",
  supabasePublishableKey: "sb_publishable_y_Px6m50rlxExpF99Afixw_uV9FC16j",

  // Apoio via Pix (opcional). Enquanto pixKey estiver vazia, o link de apoio não aparece.
  pixKey: "71983449654",
  pixName: "Adelmo Menezes de Souza", // nome que aparece no banco ao pagar, para a pessoa conferir
};
