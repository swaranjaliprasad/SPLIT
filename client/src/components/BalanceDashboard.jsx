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
    <div className="card">
      <h2>Balances</h2>

      <div className="total-box">
        <span>Total</span>
        <strong>{formatRupees(balances.total_paise)}</strong>
      </div>

      <ul className="balance-list">
        {balances.balances.map((person) => {
          const status = netStatus(person.net_paise);
          return (
            <li className="balance-row" key={person.participant_id}>
              <div className="balance-name">{person.name}</div>
              <div className="balance-figures">
                <div>
                  <span className="label">Paid</span>
                  {formatRupees(person.paid_paise)}
                </div>
                <div>
                  <span className="label">Share</span>
                  {formatRupees(person.share_paise)}
                </div>
                <div className={`balance-net ${status.className}`}>
                  {status.text}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default BalanceDashboard;