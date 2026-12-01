import { useEffect, useState } from 'react'
import { api } from '../api'

const DEFAULT_SPLIT = {
  decoration: 25,
  seating: 20,
  stage: 15,
  lighting: 10,
  food: 25,
  misc: 5
}

export default function BudgetDistributor({ budget }) {
  const [split, setSplit] = useState(DEFAULT_SPLIT)
  const [data, setData] = useState(null)

  useEffect(() => {
    api.budget(budget, split).then(setData).catch(console.error)
  }, [budget, split])

  function setPct(key, value) {
    setSplit({ ...split, [key]: Number(value) })
  }

  const sum = Object.values(split).reduce((a, b) => a + b, 0)

  return (
    <div>
      <h2>5. Budget Distributor</h2>
      <p>Total: <b>Rs {budget.toLocaleString()}</b> · Split total: {sum}%</p>

      <table>
        <thead>
          <tr><th>Category</th><th>%</th><th>Amount</th></tr>
        </thead>
        <tbody>
          {Object.keys(split).map(k => (
            <tr key={k}>
              <td style={{ textTransform: 'capitalize' }}>{k}</td>
              <td>
                <input
                  type="number"
                  value={split[k]}
                  min="0"
                  max="100"
                  onChange={e => setPct(k, e.target.value)}
                  style={{ width: '65px' }}
                />
              </td>
              <td>Rs {data ? data.breakdown[k].amount.toLocaleString() : 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        className="btn secondary"
        onClick={() => setSplit(DEFAULT_SPLIT)}
      >
        Reset Split
      </button>
    </div>
  )
}