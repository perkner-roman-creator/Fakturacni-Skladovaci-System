import { useEffect, useState } from "react";
import { invoicesAPI, clientsAPI, productsAPI } from "../api";
import { Plus, Eye, Download } from "lucide-react";
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Helper funkce pro převod českých znaků na ASCII (bez diakritiky)
const normalizeText = (text) => {
  if (!text) return '';
  const result = text
    .replace(/á/g, 'a').replace(/Á/g, 'A')
    .replace(/é/g, 'e').replace(/É/g, 'E')
    .replace(/í/g, 'i').replace(/Í/g, 'I')
    .replace(/ó/g, 'o').replace(/Ó/g, 'O')
    .replace(/ú/g, 'u').replace(/Ú/g, 'U')
    .replace(/ů/g, 'u').replace(/Ů/g, 'U')
    .replace(/ý/g, 'y').replace(/Ý/g, 'Y')
    .replace(/ě/g, 'e').replace(/Ě/g, 'E')
    .replace(/č/g, 'c').replace(/Č/g, 'C')
    .replace(/ř/g, 'r').replace(/Ř/g, 'R')
    .replace(/š/g, 's').replace(/Š/g, 'S')
    .replace(/ž/g, 'z').replace(/Ž/g, 'Z')
    .replace(/ď/g, 'd').replace(/Ď/g, 'D')
    .replace(/ť/g, 't').replace(/Ť/g, 'T')
    .replace(/ň/g, 'n').replace(/Ň/g, 'N');
  console.log('Normalizovano:', text, '->', result);
  return result;
};

function defaultInvoiceForm() {
  const today = new Date();
  const due = new Date(today);
  due.setDate(due.getDate() + 14);

  return {
    client_id: "",
    issue_date: today.toISOString().split("T")[0],
    due_date: due.toISOString().split("T")[0],
    tax_rate: 21,
    note: "",
  };
}

function defaultInvoiceItems() {
  return [{ product_id: "", description: "", quantity: 1, unit_price: 0 }];
}

function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewInvoice, setShowNewInvoice] = useState(false);
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState(() => defaultInvoiceForm());
  const [items, setItems] = useState(() => defaultInvoiceItems());
  const [saving, setSaving] = useState(false);
  const [loadingReferences, setLoadingReferences] = useState(false);

  useEffect(() => {
    loadInvoices();
  }, []);

  useEffect(() => {
    if (!showNewInvoice) return;

    const loadReferences = async () => {
      setLoadingReferences(true);
      try {
        const [clientsRes, productsRes] = await Promise.all([
          clientsAPI.getAll(),
          productsAPI.getAll(),
        ]);
        setClients(clientsRes.data || []);
        setProducts(productsRes.data || []);
        setFormData(defaultInvoiceForm());
        setItems(defaultInvoiceItems());
      } catch (error) {
        console.error("Chyba při načítání referencí:", error);
        alert("Nepodařilo se načíst klienty nebo produkty.");
      } finally {
        setLoadingReferences(false);
      }
    };

    loadReferences();
  }, [showNewInvoice]);

  const loadInvoices = async () => {
    try {
      const response = await invoicesAPI.getAll();
      setInvoices(response.data);
    } catch (error) {
      console.error("Chyba při načítání faktur:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvoice = () => {
    setShowNewInvoice(true);
  };

  const handleCloseModal = () => setShowNewInvoice(false);

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        if (field === "product_id") {
          const selected = products.find((p) => p.id === Number(value));
          return {
            ...item,
            product_id: value,
            description: item.description || selected?.name || "",
            unit_price: item.unit_price || selected?.price || item.unit_price,
          };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, { product_id: "", description: "", quantity: 1, unit_price: 0 }]);
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const subtotal = items.reduce((sum, item) => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.unit_price) || 0;
    return sum + qty * price;
  }, 0);

  const taxRateNumber = parseFloat(formData.tax_rate) || 0;
  const taxAmount = subtotal * (taxRateNumber / 100);
  const total = subtotal + taxAmount;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.client_id) {
      alert("Vyberte klienta.");
      return;
    }

    const cleanedItems = items
      .map((item) => ({
        ...item,
        description: item.description?.trim() || "",
      }))
      .filter((item) => item.description && Number(item.quantity) > 0);

    if (cleanedItems.length === 0) {
      alert("Přidejte alespoň jednu platnou položku.");
      return;
    }

    if (new Date(formData.due_date) < new Date(formData.issue_date)) {
      alert("Splatnost nesmí být dříve než datum vystavení.");
      return;
    }

    const payload = {
      client_id: Number(formData.client_id),
      issue_date: formData.issue_date,
      due_date: formData.due_date,
      tax_rate: taxRateNumber,
      note: formData.note?.trim() || undefined,
      items: cleanedItems.map((item) => ({
        product_id: item.product_id ? Number(item.product_id) : null,
        description: item.description,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
      })),
    };

    setSaving(true);
    try {
      await invoicesAPI.create(payload);
      await loadInvoices();
      setShowNewInvoice(false);
    } catch (error) {
      alert("Chyba při ukládání faktury: " + (error.response?.data?.detail || error.message));
    } finally {
      setSaving(false);
    }
  };

  const handleViewInvoice = (invoice) => {
    console.log("Kliknuto na fakturu:", invoice);
    alert(`Faktura: ${invoice.invoice_number}\nKlient: ${invoice.client.name}\nČástka: ${invoice.total.toLocaleString("cs-CZ")} Kč`);
  };

  const handleDownloadPDF = async (invoice) => {
    try {
      // Načíst detailní informace o faktuře (včetně položek)
      const response = await invoicesAPI.getOne(invoice.id);
      const detailedInvoice = response.data;

      console.log('📋 Detailní faktura:', detailedInvoice);

      // Vytvořit PDF dokument s Unicode supportem
      const doc = new jsPDF();

      // Nastavení default fontu - Courier podporuje UTF-8
      doc.setFont("courier", "normal");

      // Hlavička
      doc.setFontSize(24);
      doc.setTextColor(30, 64, 175);
      doc.text(normalizeText("FAKTURA"), 105, 20, { align: "center" });

      // Číslo faktury
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text(normalizeText(`Číslo: ${detailedInvoice.invoice_number}`), 20, 35);

      // Informace o klientovi
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text(normalizeText("Klient:"), 20, 50);
      doc.setFont("helvetica", "normal");
      doc.text(normalizeText(detailedInvoice.client?.name || "Neznámý klient"), 20, 56);
      if (detailedInvoice.client?.email) {
        doc.text(normalizeText(`Email: ${detailedInvoice.client.email}`), 20, 62);
      }
      if (detailedInvoice.client?.phone) {
        doc.text(normalizeText(`Tel: ${detailedInvoice.client.phone}`), 20, 68);
      }

      // Datumy
      doc.setFont("helvetica", "bold");
      doc.text(normalizeText("Datum vystaveni:"), 120, 50);
      doc.setFont("helvetica", "normal");
      doc.text(normalizeText(new Date(detailedInvoice.issue_date).toLocaleDateString("cs-CZ")), 120, 56);
      
      doc.setFont("helvetica", "bold");
      doc.text(normalizeText("Splatnost:"), 120, 62);
      doc.setFont("helvetica", "normal");
      doc.text(normalizeText(new Date(detailedInvoice.due_date).toLocaleDateString("cs-CZ")), 120, 68);

      // Stav faktury
      doc.setFont("helvetica", "bold");
      doc.text(normalizeText("Stav:"), 120, 74);
      doc.setFont("helvetica", "normal");
      const statusLabels = {
        draft: "Koncept",
        sent: "Odeslano",
        paid: "Zaplaceno",
        overdue: "Po splatnosti",
        cancelled: "Zruseno",
      };
      doc.text(normalizeText(statusLabels[detailedInvoice.status] || detailedInvoice.status), 120, 80);

      // Tabulka položek
      const tableData = (detailedInvoice.items || []).map((item) => [
        item.description || "",
        (item.quantity || 0).toFixed(2),
        `${(item.unit_price || 0).toLocaleString("cs-CZ", { minimumFractionDigits: 2 })} Kc`,
        `${(item.total || 0).toLocaleString("cs-CZ", { minimumFractionDigits: 2 })} Kc`,
      ]);

      let finalY = 90;
      
      if (tableData.length === 0) {
        doc.setFontSize(10);
        doc.setTextColor(150, 150, 150);
        doc.text(normalizeText("Žádné položky na faktuře"), 20, finalY);
        finalY = 120;
      } else {
        // Ručně nakreslit tabulku bez autoTable
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        
        // Headers
        doc.setFont("helvetica", "bold");
        const colWidths = [80, 25, 35, 35];
        let xPos = 20;
        doc.rect(20, finalY - 5, 170, 6);
        doc.setFillColor(30, 64, 175);
        doc.setTextColor(255, 255, 255);
        doc.text(normalizeText("Popis"), xPos, finalY, { maxWidth: colWidths[0] });
        xPos += colWidths[0];
        doc.text(normalizeText("Množ."), xPos, finalY, { align: "right", maxWidth: colWidths[1] });
        xPos += colWidths[1];
        doc.text(normalizeText("Jedn. cena"), xPos, finalY, { align: "right", maxWidth: colWidths[2] });
        xPos += colWidths[2];
        doc.text(normalizeText("Celkem"), xPos, finalY, { align: "right", maxWidth: colWidths[3] });
        
        // Body rows
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        finalY += 8;
        
        tableData.forEach((row, idx) => {
          if (finalY > 260) {
            doc.addPage();
            finalY = 20;
          }
          
          xPos = 20;
          doc.text(normalizeText(row[0]), xPos, finalY, { maxWidth: colWidths[0] - 2 });
          xPos += colWidths[0];
          doc.text(normalizeText(row[1]), xPos, finalY, { align: "right", maxWidth: colWidths[1] - 2 });
          xPos += colWidths[1];
          doc.text(normalizeText(row[2]), xPos, finalY, { align: "right", maxWidth: colWidths[2] - 2 });
          xPos += colWidths[2];
          doc.text(normalizeText(row[3]), xPos, finalY, { align: "right", maxWidth: colWidths[3] - 2 });
          
          finalY += 6;
          if (idx < tableData.length - 1) {
            doc.setDrawColor(220, 220, 220);
            doc.line(20, finalY - 1, 190, finalY - 1);
          }
        });
        
        finalY += 4;
      }
      
      // Vypočítat mezisoučet z položek, pokud není v API
      const calculatedSubtotal = (detailedInvoice.items || []).reduce((sum, item) => {
        return sum + ((item.quantity || 0) * (item.unit_price || 0));
      }, 0);
      
      const subtotal = detailedInvoice.subtotal || calculatedSubtotal;
      const taxRate = detailedInvoice.tax_rate || 0;
      const taxAmount = detailedInvoice.tax_amount || (subtotal * (taxRate / 100));
      const total = detailedInvoice.total || (subtotal + taxAmount);
      const paidAmount = detailedInvoice.paid_amount || 0;

      // Shrnutí - s lepším formátováním
      const summaryStartY = finalY + 10;
      const labelX = 20;
      const valueX = 185;
      
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      
      // Mezisoučet
      doc.text(normalizeText("Mezisoučet:"), labelX, summaryStartY);
      const subtotalText = normalizeText(`${subtotal.toLocaleString("cs-CZ", { minimumFractionDigits: 2 })} Kč`);
      doc.text(subtotalText, valueX, summaryStartY, { align: "right" });

      // DPH
      doc.text(normalizeText(`DPH (${taxRate}%):`), labelX, summaryStartY + 7);
      const taxText = normalizeText(`${taxAmount.toLocaleString("cs-CZ", { minimumFractionDigits: 2 })} Kč`);
      doc.text(taxText, valueX, summaryStartY + 7, { align: "right" });

      // Čára pod DPH
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.3);
      doc.line(labelX, summaryStartY + 11, valueX + 5, summaryStartY + 11);
      
      // Celkem - ČERNÝ text, TUČNÝ
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(normalizeText("CELKEM K ÚHRADĚ:"), labelX, summaryStartY + 18);
      const totalText = normalizeText(`${total.toLocaleString("cs-CZ", { minimumFractionDigits: 2 })} Kč`);
      doc.text(totalText, valueX, summaryStartY + 18, { align: "right" });

      // Zaplacená částka
      if (paidAmount > 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(0, 128, 0);
        doc.text(normalizeText("Zaplaceno:"), labelX, summaryStartY + 26);
        const paidText = normalizeText(`${paidAmount.toLocaleString("cs-CZ", { minimumFractionDigits: 2 })} Kč`);
        doc.text(paidText, valueX, summaryStartY + 26, { align: "right" });
      }

      // Poznámka
      if (detailedInvoice.note) {
        doc.setFontSize(10);
        doc.setFont("helvetica", "italic");
        doc.setTextColor(100, 100, 100);
        doc.text(normalizeText("Poznámka:"), 20, summaryStartY + 35);
        doc.setFont("helvetica", "normal");
        const splitNote = doc.splitTextToSize(normalizeText(detailedInvoice.note), 170);
        doc.text(splitNote, 20, summaryStartY + 41);
      }

      // Uložit/Zobrazit PDF - s fallback pro mobily
      const fileName = `faktura_${detailedInvoice.invoice_number}.pdf`;
      
      // Detekce mobilního zařízení
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      if (isMobile) {
        // Na mobilech: otevřít v novém okně nebo stáhnout přes blob
        try {
          const pdfBlob = doc.output('blob');
          const pdfUrl = URL.createObjectURL(pdfBlob);
          
          // Vytvořit odkaz a kliknout
          const link = document.createElement('a');
          link.href = pdfUrl;
          link.download = fileName;
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          
          // Cleanup
          setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(pdfUrl);
          }, 100);
        } catch (e) {
          console.warn('Blob fallback selhalo, otevírám v novém okně:', e);
          // Fallback - otevřít v novém okně
          const pdfUrl = doc.output('datauristring');
          window.open(pdfUrl, '_blank');
        }
      } else {
        // Na PC: klasické stažení
        doc.save(fileName);
      }
    } catch (error) {
      console.error("❌ Chyba při generování PDF:", error);
      alert(`Chyba: ${error.message || "Nepodařilo se vygenerovat PDF faktury."}`);
    }
  };

  const getStatusBadge = (status) => {
    const classes = {
      draft: "bg-gray-100 text-gray-800",
      sent: "bg-blue-100 text-blue-800",
      paid: "bg-green-100 text-green-800",
      overdue: "bg-red-100 text-red-800",
      cancelled: "bg-gray-100 text-gray-500",
    };

    const labels = {
      draft: "Koncept",
      sent: "Odesláno",
      paid: "Zaplaceno",
      overdue: "Po splatnosti",
      cancelled: "Zrušeno",
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${classes[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Faktury</h1>
        <button
          type="button"
          onClick={handleCreateInvoice}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={20} />
          Nová faktura
        </button>
      </div>

      <div className="card" style={{ marginTop: "2rem" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "3rem 0" }}>Načítání...</div>
        ) : invoices.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem 0", color: "#64748b" }}>Žádné faktury</div>
        ) : (
          <div className="table-container">
            <table className="table-wrapper" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #e2e8f0", backgroundColor: "#f8fafc" }}>
                  <th style={{ textAlign: "left", padding: "1rem", fontWeight: "700", color: "#334155", fontSize: "0.875rem" }}>Číslo</th>
                  <th style={{ textAlign: "left", padding: "1rem", fontWeight: "700", color: "#334155", fontSize: "0.875rem" }}>Klient</th>
                  <th style={{ textAlign: "left", padding: "1rem", fontWeight: "700", color: "#334155", fontSize: "0.875rem" }}>Datum</th>
                  <th style={{ textAlign: "left", padding: "1rem", fontWeight: "700", color: "#334155", fontSize: "0.875rem" }}>Splatnost</th>
                  <th style={{ textAlign: "right", padding: "1rem", fontWeight: "700", color: "#334155", fontSize: "0.875rem" }}>Částka</th>
                  <th style={{ textAlign: "center", padding: "1rem", fontWeight: "700", color: "#334155", fontSize: "0.875rem" }}>Stav</th>
                  <th style={{ textAlign: "right", padding: "1rem", fontWeight: "700", color: "#334155", fontSize: "0.875rem" }}>Akce</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    style={{ borderBottom: "1px solid #e2e8f0", transition: "background-color 0.2s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f1f5f9")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                  >
                    <td style={{ padding: "1.25rem 1rem", fontWeight: "500", color: "#1e293b" }} data-label="Číslo">{invoice.invoice_number}</td>
                    <td style={{ padding: "1.25rem 1rem", color: "#64748b" }} data-label="Klient">{invoice.client.name}</td>
                    <td style={{ padding: "1.25rem 1rem", color: "#64748b" }} data-label="Datum">
                      {new Date(invoice.issue_date).toLocaleDateString("cs-CZ")}
                    </td>
                    <td style={{ padding: "1.25rem 1rem", color: "#64748b" }} data-label="Splatnost">
                      {new Date(invoice.due_date).toLocaleDateString("cs-CZ")}
                    </td>
                    <td style={{ padding: "1.25rem 1rem", textAlign: "right", fontWeight: "500" }} data-label="Částka">
                      {invoice.total.toLocaleString("cs-CZ")} Kč
                    </td>
                    <td style={{ padding: "1.25rem 1rem", textAlign: "center" }} data-label="Stav">
                      {getStatusBadge(invoice.status)}
                    </td>
                    <td style={{ padding: "1.25rem 1rem", textAlign: "right" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewInvoice(invoice);
                          }}
                          className="btn-icon"
                          style={{
                            padding: "0.5rem",
                            backgroundColor: "#eff6ff",
                            border: "1px solid #1e40af",
                            color: "#1e40af",
                            cursor: "pointer",
                            borderRadius: "0.5rem",
                            transition: "all 0.2s",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            minWidth: "2rem",
                            minHeight: "2rem",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = "#1e40af";
                            e.currentTarget.style.color = "#ffffff";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = "#eff6ff";
                            e.currentTarget.style.color = "#1e40af";
                          }}
                          title="Zobrazit fakturu"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadPDF(invoice);
                          }}
                          className="btn-icon"
                          style={{
                            padding: "0.5rem",
                            backgroundColor: "#f0fdf4",
                            border: "1px solid #10b981",
                            color: "#10b981",
                            cursor: "pointer",
                            borderRadius: "0.5rem",
                            transition: "all 0.2s",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            minWidth: "2rem",
                            minHeight: "2rem",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = "#10b981";
                            e.currentTarget.style.color = "#ffffff";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = "#f0fdf4";
                            e.currentTarget.style.color = "#10b981";
                          }}
                          title="Stáhnout PDF"
                        >
                          <Download size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showNewInvoice && (
        <div style={{ marginTop: "2rem" }}>
          <div className="card" style={{ padding: "1.25rem", border: "1px solid #e2e8f0", borderRadius: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h2 style={{ fontSize: "1.25rem", fontWeight: "700", margin: 0, color: "#1e293b" }}>Nová faktura</h2>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn btn-secondary btn-sm"
                >
                  Zavřít
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: "1.25rem" }}>
                <label className="label">Klient *</label>
                <select
                  className="input"
                  value={formData.client_id}
                  onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                  disabled={loadingReferences}
                  required
                >
                  <option value="">Vyberte klienta</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>{client.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: "1.25rem" }}>
                <label className="label">Datum vystavení *</label>
                <input
                  type="date"
                  className="input"
                  value={formData.issue_date}
                  onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                  required
                />
              </div>

              <div style={{ marginBottom: "1.25rem" }}>
                <label className="label">Splatnost *</label>
                <input
                  type="date"
                  className="input"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  required
                />
              </div>

              <div style={{ marginBottom: "1.25rem" }}>
                <label className="label">DPH (%)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input"
                  value={formData.tax_rate}
                  onChange={(e) => setFormData({ ...formData, tax_rate: e.target.value })}
                />
              </div>

              <div style={{ marginBottom: "1.25rem" }}>
                <label className="label">Poznámka</label>
                <textarea
                  className="input"
                  rows="2"
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  placeholder="Nepovinná interní poznámka"
                />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                <h3 style={{ fontWeight: "700", fontSize: "1rem", margin: 0, color: "#1f2937" }}>Položky</h3>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleAddItem} disabled={loadingReferences}>
                  Přidat položku
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.25rem" }}>
                {items.map((item, index) => (
                  <div key={index} style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1rem" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.75rem" }} className="invoice-item-grid">
                      <div>
                        <label className="label">Produkt</label>
                        <select
                          className="input"
                          value={item.product_id}
                          onChange={(e) => handleItemChange(index, "product_id", e.target.value)}
                          disabled={loadingReferences}
                        >
                          <option value="">Vlastní popis</option>
                          {products.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="label">Popis *</label>
                        <input
                          className="input"
                          value={item.description}
                          onChange={(e) => handleItemChange(index, "description", e.target.value)}
                          placeholder="Název služby / položky"
                          required
                        />
                      </div>
                      <div>
                        <label className="label">Množství *</label>
                        <input
                          type="number"
                          step="0.01"
                          className="input"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, "quantity", e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className="label">Jedn. cena *</label>
                        <input
                          type="number"
                          step="0.01"
                          className="input"
                          value={item.unit_price}
                          onChange={(e) => handleItemChange(index, "unit_price", e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className="label">Mezisoučet</label>
                        <div className="input" style={{ backgroundColor: "#f8fafc" }}>
                          {(Math.max(parseFloat(item.quantity) || 0, 0) * (parseFloat(item.unit_price) || 0)).toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč
                        </div>
                      </div>
                    </div>
                    <div style={{ marginTop: "0.75rem", textAlign: "right" }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleRemoveItem(index)} disabled={items.length === 1}>
                        Odebrat
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1rem", alignItems: "start", marginTop: "1rem" }} className="invoice-summary-grid">
                <div style={{ border: "1px dashed #cbd5e1", borderRadius: "10px", padding: "1rem", background: "#f8fafc" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem", fontWeight: "600", color: "#334155" }}>
                    <span>Mezisoučet</span>
                    <span>{subtotal.toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem", color: "#475569" }}>
                    <span>DPH ({taxRateNumber}%):</span>
                    <span>{taxAmount.toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "700", fontSize: "1.05rem", color: "#0f172a" }}>
                    <span>Celkem k úhradě</span>
                    <span>{total.toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", justifyContent: "flex-end" }}>
                  <button type="button" className="btn btn-secondary" onClick={handleCloseModal} disabled={saving}>
                    Zrušit
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving || loadingReferences}>
                    {saving ? "Ukládám..." : "Vytvořit fakturu"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Invoices;
