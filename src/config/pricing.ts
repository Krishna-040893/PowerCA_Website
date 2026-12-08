// Server Installation & Configuration charge (in rupees, before GST).
// Added on top of the license for a first-time purchase at an address, and shown
// as its own line on the checkout summary and the invoice. Also the price of the
// standalone "Server Installation & Configuration" plan on the pricing page.
export const SERVER_INSTALLATION_CHARGE = 10000

// The Server Installation & Configuration plan carries no subscription charge
// until this moment (31 March 2027, end of day, India time). Its renewal - the
// regular annual license - opens once it has passed, i.e. from 1 April 2027.
export const SERVER_PLAN_FREE_UNTIL = '2027-03-31T23:59:59+05:30'
