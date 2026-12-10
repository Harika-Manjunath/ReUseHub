import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import "./DashboardCharts.css";

const COLORS = ["#218653", "#946500", "#c0392b", "#315a9b", "#777777"];

function ChartPanel({ title, children, isEmpty }) {
  return (
    <article className="chart-panel">
      <h3>{title}</h3>
      {isEmpty ? (
        <div className="chart-empty">No chart data available yet.</div>
      ) : (
        <div className="chart-container">{children}</div>
      )}
    </article>
  );
}

function countBy(items, getKey) {
  const counts = {};

  items.forEach((item) => {
    const key = getKey(item);
    if (key) counts[key] = (counts[key] || 0) + 1;
  });

  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}

export function DonorCharts({ donations, loading }) {
  if (loading) {
    return (
      <section className="charts-grid">
        <article className="chart-panel"><h3>Loading charts...</h3></article>
      </section>
    );
  }

  const statusData = countBy(donations, (donation) => donation.status);
  const categoryData = countBy(donations, (donation) => donation.category);

  const monthlyCounts = {};
  donations.forEach((donation) => {
    if (!donation.createdAt) return;
    const date = new Date(donation.createdAt);
    if (Number.isNaN(date.getTime())) return;
    const month = date.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric"
    });
    monthlyCounts[month] = (monthlyCounts[month] || 0) + 1;
  });
  const monthlyData = Object.entries(monthlyCounts)
    .map(([month, donationsCount]) => ({ month, donations: donationsCount }))
    .sort((a, b) => new Date(a.month) - new Date(b.month));

  return (
    <section className="charts-grid">
      <ChartPanel title="Donation Status" isEmpty={statusData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={statusData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="45%"
              outerRadius="75%"
            >
              {statusData.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="Donations by Category" isEmpty={categoryData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={categoryData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" name="Donations" fill="#218653" />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="Monthly Donation Activity" isEmpty={monthlyData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="donations"
              name="Donations"
              stroke="#218653"
              strokeWidth={3}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartPanel>
    </section>
  );
}

export function OrganizationCharts({ needs, donations, loading }) {
  if (loading) {
    return (
      <section className="charts-grid">
        <article className="chart-panel"><h3>Loading charts...</h3></article>
      </section>
    );
  }

  const fulfilmentData = needs.map((need) => ({
    name: need.itemName,
    requested: need.quantity || 0,
    received: need.receivedQuantity || 0
  }));
  const statusData = countBy(donations, (donation) => donation.status);

  const categoryTotals = {};
  donations
    .filter((donation) => ["Accepted", "Completed"].includes(donation.status))
    .forEach((donation) => {
      const category = donation.category || "Other";
      categoryTotals[category] =
        (categoryTotals[category] || 0) + (donation.quantity || 0);
    });
  const categoryData = Object.entries(categoryTotals).map(([name, quantity]) => ({
    name,
    quantity
  }));

  return (
    <section className="charts-grid">
      <ChartPanel title="Need Fulfilment Progress" isEmpty={fulfilmentData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={fulfilmentData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar dataKey="requested" name="Requested" fill="#d5ded7" />
            <Bar dataKey="received" name="Received" fill="#218653" />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="Donation Status" isEmpty={statusData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={statusData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius="75%"
            >
              {statusData.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="Donations Received by Category" isEmpty={categoryData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={categoryData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="quantity" name="Quantity" fill="#218653" />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>
    </section>
  );
}
