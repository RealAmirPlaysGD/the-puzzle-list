// Stripe Payment Links for the shop.
// Make one link for each plan and price in the Stripe Dashboard.
// Paste the full link between the quotes, for example:
//   monthly: "https://buy.stripe.com/abc123"
// Leave a link empty and the shop shows "Payment links are not set up yet."

export const VIP_PAYMENT_LINKS = {
  vip: {
    monthly: "",
    yearly: "https://buy.stripe.com/test_3cI6oI6zg650fcB2AcdAk00"
  },
  basic: {
    monthly: "",
    yearly: ""
  }
};

export function getPaymentLink(plan, price) {
  const link = VIP_PAYMENT_LINKS[plan]?.[price];
  return link ? link.trim() : "";
}
