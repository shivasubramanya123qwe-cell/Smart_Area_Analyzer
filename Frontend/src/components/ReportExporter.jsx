import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { useState } from 'react'

export default function ReportExporter({ venue, theme, seating, budget }) {
  const [busy, setBusy] = useState(false)

  async function downloadReport() {
    setBusy(true)
    try {
      // Wait a moment so React finishes any pending renders
      await new Promise(r => setTimeout(r, 100))

      const page = document.querySelector('.app')
      const canvas = await html2canvas(page, {
        backgroundColor: '#0f172a',
        scale: 2,
        useCORS: true,
        logging: false,
      })

      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      const imgHeight = (canvas.height * pdfWidth) / canvas.width

      let y = 0
      let remaining = imgHeight

      // Handle multi-page if content is tall
      while (remaining > 0) {
        pdf.addImage(imgData, 'PNG', 0, y, pdfWidth, imgHeight)
        remaining -= pdfHeight
        y -= pdfHeight
        if (remaining > 0) pdf.addPage()
      }

      const filename = `venue-${venue.length}x${venue.width}-${theme}.pdf`
      pdf.save(filename)
    } catch (err) {
      console.error(err)
      alert('Failed to export PDF: ' + err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
      padding: 16,
      background: '#111c33',
      border: '1px solid #1e293b',
      borderRadius: 12,
    }}>
      <div>
        <h3 style={{ margin: 0, color: '#38bdf8' }}>📄 Export Analysis</h3>
        <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>
          Download the full report as PDF for sharing with clients
        </p>
      </div>
      <button
        className="btn"
        onClick={downloadReport}
        disabled={busy}
        style={{ opacity: busy ? 0.6 : 1 }}
      >
        {busy ? 'Generating…' : '⬇ Download PDF'}
      </button>
    </div>
  )
}