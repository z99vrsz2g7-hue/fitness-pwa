import { useState } from 'react'
import FitnessPlaner from './FitnessPlaner'
import KalorienTracker from './KalorienTracker'

export default function App() {
  const [aktiveTab, setAktiveTab] = useState('training')

  return (
    <div style={{ minHeight: '100vh', background: '#0D0F12' }}>
      <div style={{ paddingBottom: 'calc(60px + env(safe-area-inset-bottom))' }}>
        {aktiveTab === 'training' ? <FitnessPlaner /> : <KalorienTracker />}
      </div>

      {/* Bottom Navigation */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: '#13161B',
        borderTop: '1px solid #1E2228',
        display: 'flex',
        paddingBottom: 'env(safe-area-inset-bottom)',
        zIndex: 1000,
      }}>
        {[
          { key: 'training', icon: '💪', label: 'Training' },
          { key: 'tracker',  icon: '📊', label: 'Tracker'  },
        ].map(tab => (
          <button key={tab.key} onClick={() => setAktiveTab(tab.key)} style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            padding: '10px 8px 8px',
            color: aktiveTab === tab.key ? '#E84B2A' : '#555',
            cursor: 'pointer',
            fontFamily: 'Georgia, serif',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '3px',
            borderTop: aktiveTab === tab.key ? '2px solid #E84B2A' : '2px solid transparent',
            marginTop: '-1px',
            transition: 'color 0.15s',
          }}>
            <span style={{ fontSize: '20px', lineHeight: 1 }}>{tab.icon}</span>
            <span style={{ fontSize: '10px', letterSpacing: '0.5px' }}>{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
