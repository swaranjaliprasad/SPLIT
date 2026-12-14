import { formatRupees } from "../utils/money.js";
import "./TripViews.css";

// Turns a net balance (in paise) into the words and colour shown on screen
function netStatus(netPaise) {
  if (netPaise > 0) {
    return { text: `Gets back ${formatRupees(netPaise)}`, className: "gets" };
  }
  if (netPaise < 0) {
    return { text: `Owes ${formatRupees(-netPaise)}`, className: "owes" };
  }
  return { text: "Settled", className: "even" };
}

function BalanceDashboard({ balances }) {
  return (
    <section className="ledger-section drop-in">
      <div className="ledger-head">
        <h2 className="section-title">Balances</h2>
        <div className="ledger-total">
          <span className="label">Total spent</span>
          <strong className="num">{formatRupees(balances.total_paise)}</strong>
        </div>
      </div>

      <table className="ledger">
        <thead>
          <tr>
            <th>Friend</th>
            <th>Paid</th>
            <th>Share</th>
            <th>Balance</th>
          </tr>
        </thead>
        <tbody>
          {balances.balances.map((person) => {
            const status = netStatus(person.net_paise);
            return (
              <tr key={person.participant_id}>
                <th scope="row">{person.name}</th>
                <td className="num" data-label="Paid">
                  {formatRupees(person.paid_paise)}
                </td>
                <td className="num" data-label="Share">
                  {formatRupees(person.share_paise)}
                </td>
                <td data-label="Balance">
                  <span className={`status ${status.className}`}>{status.text}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export default BalanceDashboard;