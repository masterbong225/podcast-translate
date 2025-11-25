'use client'

import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Users, DollarSign, FileText, TrendingUp } from 'lucide-react'

export default function AdminPage() {
  const { data: session } = useSession()
  const [selectedTab, setSelectedTab] = useState<'overview' | 'users' | 'payments' | 'projects'>('overview')

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const res = await fetch('/api/admin/stats')
      return res.json()
    },
  })

  const { data: users } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const res = await fetch('/api/admin/users')
      return res.json()
    },
    enabled: selectedTab === 'users',
  })

  // TODO: Skontrolovať, či používateľ má admin práva
  // if (!session?.user?.isAdmin) {
  //   return <div>Nemáte oprávnenie</div>
  // }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Admin Panel</h1>
          <span className="text-sm text-gray-600">{session?.user?.email}</span>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-2 border-b mb-6">
          {[
            { id: 'overview', label: 'Prehľad' },
            { id: 'users', label: 'Používatelia' },
            { id: 'payments', label: 'Platby' },
            { id: 'projects', label: 'Projekty' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id as any)}
              className={`px-4 py-2 font-medium ${
                selectedTab === tab.id
                  ? 'border-b-2 border-primary-600 text-primary-600'
                  : 'text-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {selectedTab === 'overview' && stats && (
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Celkoví používatelia</p>
                  <p className="text-3xl font-bold">{stats.totalUsers}</p>
                </div>
                <Users className="w-12 h-12 text-primary-600" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Celkové príjmy</p>
                  <p className="text-3xl font-bold">{stats.totalRevenue} €</p>
                </div>
                <DollarSign className="w-12 h-12 text-green-600" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Aktívne projekty</p>
                  <p className="text-3xl font-bold">{stats.activeProjects}</p>
                </div>
                <FileText className="w-12 h-12 text-blue-600" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Rast</p>
                  <p className="text-3xl font-bold">+{stats.growth}%</p>
                </div>
                <TrendingUp className="w-12 h-12 text-purple-600" />
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {selectedTab === 'users' && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Balíček</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Kredity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dátum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {users?.map((user: any) => (
                  <tr key={user.id}>
                    <td className="px-6 py-4 whitespace-nowrap">{user.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{user.subscriptionTier}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{user.credits.toFixed(2)} min</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {new Date(user.createdAt).toLocaleDateString('sk-SK')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Payments Tab */}
        {selectedTab === 'payments' && (
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600">Zoznam platieb (implementácia v pláne)</p>
          </div>
        )}

        {/* Projects Tab */}
        {selectedTab === 'projects' && (
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600">Zoznam projektov (implementácia v pláne)</p>
          </div>
        )}
      </main>
    </div>
  )
}

