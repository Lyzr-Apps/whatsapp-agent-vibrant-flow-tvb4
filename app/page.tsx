'use client'

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { IoLogoWhatsapp } from 'react-icons/io'
import { VscGithub } from 'react-icons/vsc'
import { FiCalendar, FiClock, FiMapPin, FiExternalLink, FiCheck, FiX, FiAlertCircle, FiTrash2, FiSend, FiLoader, FiInbox } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'

const AGENT_ID = '698f3b3067f3dcb83eaa45ed'

interface ExtractedEvent {
  title: string
  date: string
  time: string
  location: string
  description: string
  github_issue_url: string
  github_issue_number: number
  status: string
}

interface AgentResult {
  events_found: number
  events: ExtractedEvent[]
  summary: string
}

const SAMPLE_MESSAGES = `Hey everyone! Quick reminder about upcoming events:

1. Team Standup Meeting - Tomorrow (Feb 15, 2026) at 9:30 AM in Conference Room B. We'll be discussing sprint progress and blockers.

2. Product Launch Party - Feb 20, 2026 at 6:00 PM at The Rooftop Lounge, 123 Main St. Celebrating the v2.0 release! Snacks and drinks provided.

3. Code Review Workshop - Feb 22, 2026 from 2:00 PM to 4:00 PM in the Dev Lab. Bring your laptops. Sarah will lead the session on best practices.

4. Company All-Hands - Feb 28, 2026 at 10:00 AM in the Main Auditorium. CEO will share Q1 results and roadmap updates.

Please RSVP for the launch party by Friday!`

const SAMPLE_RESULTS: AgentResult = {
  events_found: 4,
  events: [
    {
      title: 'Team Standup Meeting',
      date: 'Feb 15, 2026',
      time: '9:30 AM',
      location: 'Conference Room B',
      description: 'Discussing sprint progress and blockers with the team.',
      github_issue_url: 'https://github.com/myusername/my-events-repo/issues/1',
      github_issue_number: 1,
      status: 'success'
    },
    {
      title: 'Product Launch Party',
      date: 'Feb 20, 2026',
      time: '6:00 PM',
      location: 'The Rooftop Lounge, 123 Main St',
      description: 'Celebrating the v2.0 release! Snacks and drinks provided.',
      github_issue_url: 'https://github.com/myusername/my-events-repo/issues/2',
      github_issue_number: 2,
      status: 'success'
    },
    {
      title: 'Code Review Workshop',
      date: 'Feb 22, 2026',
      time: '2:00 PM - 4:00 PM',
      location: 'Dev Lab',
      description: 'Sarah will lead the session on best practices. Bring your laptops.',
      github_issue_url: 'https://github.com/myusername/my-events-repo/issues/3',
      github_issue_number: 3,
      status: 'success'
    },
    {
      title: 'Company All-Hands',
      date: 'Feb 28, 2026',
      time: '10:00 AM',
      location: 'Main Auditorium',
      description: 'CEO will share Q1 results and roadmap updates.',
      github_issue_url: 'https://github.com/myusername/my-events-repo/issues/4',
      github_issue_number: 4,
      status: 'success'
    }
  ],
  summary: '4 events were successfully extracted from the WhatsApp messages and exported as GitHub issues to myusername/my-events-repo.'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function EventCard({ event }: { event: ExtractedEvent }) {
  const isSuccess = event?.status?.toLowerCase() === 'success'

  return (
    <Card className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md rounded-[0.875rem] transition-all duration-300 hover:shadow-lg hover:translate-y-[-2px]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="font-semibold text-[15px] text-gray-900 tracking-[-0.01em] leading-[1.55] flex-1">
            {event?.title ?? 'Untitled Event'}
          </h3>
          <div className="flex items-center gap-1.5 shrink-0">
            {isSuccess ? (
              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50 gap-1 text-xs font-medium">
                <FiCheck className="w-3 h-3" />
                Synced
              </Badge>
            ) : (
              <Badge variant="destructive" className="gap-1 text-xs font-medium">
                <FiX className="w-3 h-3" />
                Failed
              </Badge>
            )}
          </div>
        </div>

        <div className="space-y-2 mb-3">
          {event?.date && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <FiCalendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span className="tracking-[-0.01em]">{event.date}</span>
            </div>
          )}
          {event?.time && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <FiClock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span className="tracking-[-0.01em]">{event.time}</span>
            </div>
          )}
          {event?.location && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <FiMapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span className="tracking-[-0.01em]">{event.location}</span>
            </div>
          )}
        </div>

        {event?.description && (
          <p className="text-sm text-gray-500 mb-4 tracking-[-0.01em] leading-[1.55] line-clamp-2">
            {event.description}
          </p>
        )}

        <div className="flex items-center justify-between">
          {(event?.github_issue_number ?? 0) > 0 && (
            <span className="text-xs text-gray-400 font-medium">
              Issue #{event.github_issue_number}
            </span>
          )}
          {event?.github_issue_url && (
            <a
              href={event.github_issue_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
            >
              <VscGithub className="w-3.5 h-3.5" />
              View on GitHub
              <FiExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function AgentInfoPanel({ activeAgentId, isProcessing }: { activeAgentId: string | null; isProcessing: boolean }) {
  return (
    <Card className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md rounded-[0.875rem]">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${isProcessing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
            <div>
              <p className="text-xs font-medium text-gray-700 tracking-[-0.01em]">Event Extractor Agent</p>
              <p className="text-[11px] text-gray-400">Parses WhatsApp messages, creates GitHub issues</p>
            </div>
          </div>
          <Badge variant="outline" className="text-[10px] font-mono text-gray-400 border-gray-200">
            {AGENT_ID.slice(0, 8)}...
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}

export default function Page() {
  const [messageContent, setMessageContent] = useState('')
  const [repoOwner, setRepoOwner] = useState('')
  const [repoName, setRepoName] = useState('')
  const [exportFormat, setExportFormat] = useState<'issue' | 'markdown'>('issue')
  const [isProcessing, setIsProcessing] = useState(false)
  const [results, setResults] = useState<AgentResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)

  const displayMessage = showSample && !messageContent ? SAMPLE_MESSAGES : messageContent
  const displayRepoOwner = showSample && !repoOwner ? 'myusername' : repoOwner
  const displayRepoName = showSample && !repoName ? 'my-events-repo' : repoName
  const displayResults = showSample && !results ? SAMPLE_RESULTS : results

  const canSubmit = (displayMessage.trim().length > 0) && (displayRepoOwner.trim().length > 0) && (displayRepoName.trim().length > 0) && !isProcessing

  const handleExtract = async () => {
    const msgToSend = displayMessage.trim()
    const ownerToSend = displayRepoOwner.trim()
    const nameToSend = displayRepoName.trim()

    if (!msgToSend || !ownerToSend || !nameToSend) return

    setIsProcessing(true)
    setError(null)
    setResults(null)
    setActiveAgentId(AGENT_ID)

    try {
      const message = `Please extract all events from the following WhatsApp messages and create GitHub ${exportFormat === 'issue' ? 'issues' : 'markdown files'} for each event in the repository ${ownerToSend}/${nameToSend}.\n\nWhatsApp Messages:\n${msgToSend}`

      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        let parsed = result?.response?.result
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed)
          } catch {
            setError('Failed to parse agent response. The agent returned an unexpected format.')
            setIsProcessing(false)
            setActiveAgentId(null)
            return
          }
        }

        const events = Array.isArray(parsed?.events) ? parsed.events : []
        const agentResult: AgentResult = {
          events_found: typeof parsed?.events_found === 'number' ? parsed.events_found : events.length,
          events: events,
          summary: parsed?.summary ?? `${events.length} event(s) processed.`
        }
        setResults(agentResult)
      } else {
        setError(result?.error ?? result?.response?.message ?? 'An unexpected error occurred. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error. Please check your connection and try again.')
    } finally {
      setIsProcessing(false)
      setActiveAgentId(null)
    }
  }

  const handleClear = () => {
    setMessageContent('')
    setRepoOwner('')
    setRepoName('')
    setExportFormat('issue')
    setResults(null)
    setError(null)
    setShowSample(false)
  }

  const successCount = Array.isArray(displayResults?.events)
    ? displayResults.events.filter(e => e?.status?.toLowerCase() === 'success').length
    : 0
  const failCount = Array.isArray(displayResults?.events)
    ? displayResults.events.filter(e => e?.status?.toLowerCase() !== 'success').length
    : 0

  return (
    <div
      className="min-h-screen font-sans tracking-[-0.01em] leading-[1.55]"
      style={{ background: 'linear-gradient(135deg, hsl(210 15% 99%) 0%, hsl(200 20% 97%) 35%, hsl(220 15% 98%) 70%, hsl(190 10% 99%) 100%)' }}
    >
      {/* Header */}
      <header className="border-b border-gray-200/60 bg-white/50 backdrop-blur-[16px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-[0.875rem] bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-md shadow-green-500/20">
                  <IoLogoWhatsapp className="w-5 h-5 text-white" />
                </div>
                <div className="w-5 h-[2px] bg-gray-300 rounded-full" />
                <div className="w-10 h-10 rounded-[0.875rem] bg-gradient-to-br from-gray-800 to-gray-950 flex items-center justify-center shadow-md shadow-gray-900/20">
                  <VscGithub className="w-5 h-5 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900 tracking-[-0.02em]">
                  WhatsApp to GitHub Event Sync
                </h1>
                <p className="text-sm text-gray-500">
                  Extract events from WhatsApp messages and export them as GitHub issues
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Label htmlFor="sample-toggle" className="text-sm text-gray-500 font-medium cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSample}
                onCheckedChange={setShowSample}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

          {/* Left Column: Input */}
          <div className="lg:col-span-2 space-y-5">

            {/* Message Input */}
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md rounded-[0.875rem]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <IoLogoWhatsapp className="w-4 h-4 text-green-500" />
                  WhatsApp Messages
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Textarea
                  placeholder="Paste your WhatsApp messages here..."
                  value={showSample && !messageContent ? SAMPLE_MESSAGES : messageContent}
                  onChange={(e) => {
                    setMessageContent(e.target.value)
                  }}
                  className="min-h-[200px] resize-y bg-white/60 border-gray-200 rounded-xl text-sm placeholder:text-gray-400 focus:border-blue-400 focus:ring-blue-400/20 tracking-[-0.01em] leading-[1.55]"
                />
                <p className="text-xs text-gray-400 mt-2">
                  Paste one or more WhatsApp messages containing event details
                </p>
              </CardContent>
            </Card>

            {/* GitHub Config */}
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md rounded-[0.875rem]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <VscGithub className="w-4 h-4 text-gray-700" />
                  GitHub Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-500">Repository Owner</Label>
                    <Input
                      placeholder="e.g. myusername"
                      value={showSample && !repoOwner ? 'myusername' : repoOwner}
                      onChange={(e) => setRepoOwner(e.target.value)}
                      className="bg-white/60 border-gray-200 rounded-xl text-sm placeholder:text-gray-400"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-500">Repository Name</Label>
                    <Input
                      placeholder="e.g. my-events-repo"
                      value={showSample && !repoName ? 'my-events-repo' : repoName}
                      onChange={(e) => setRepoName(e.target.value)}
                      className="bg-white/60 border-gray-200 rounded-xl text-sm placeholder:text-gray-400"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-gray-500">Export Format</Label>
                  <Select value={exportFormat} onValueChange={(v: string) => setExportFormat(v as 'issue' | 'markdown')}>
                    <SelectTrigger className="bg-white/60 border-gray-200 rounded-xl text-sm">
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="issue">GitHub Issue</SelectItem>
                      <SelectItem value="markdown">Markdown File</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                className="w-full h-11 rounded-xl font-medium text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 transition-all duration-200"
                disabled={!canSubmit}
                onClick={handleExtract}
              >
                {isProcessing ? (
                  <span className="flex items-center gap-2">
                    <FiLoader className="w-4 h-4 animate-spin" />
                    Extracting Events...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <FiSend className="w-4 h-4" />
                    Extract & Export Events
                  </span>
                )}
              </Button>
              <Button
                variant="ghost"
                className="w-full h-9 rounded-xl font-medium text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100/60"
                onClick={handleClear}
                disabled={isProcessing}
              >
                <FiTrash2 className="w-3.5 h-3.5 mr-1.5" />
                Clear All
              </Button>
            </div>

            {/* Status */}
            {(isProcessing || displayResults || error) && (
              <Card className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md rounded-[0.875rem]">
                <CardContent className="p-4">
                  {isProcessing && (
                    <div className="flex items-center gap-2.5 text-sm text-blue-600">
                      <FiLoader className="w-4 h-4 animate-spin" />
                      <span className="font-medium">Processing WhatsApp messages...</span>
                    </div>
                  )}
                  {!isProcessing && displayResults && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-emerald-600">
                        <FiCheck className="w-4 h-4" />
                        <span className="font-medium">Extraction complete</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          {successCount} succeeded
                        </span>
                        {failCount > 0 && (
                          <span className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                            {failCount} failed
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  {!isProcessing && error && (
                    <div className="flex items-center gap-2.5 text-sm text-red-600">
                      <FiAlertCircle className="w-4 h-4" />
                      <span className="font-medium">Error occurred</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Agent Info */}
            <AgentInfoPanel activeAgentId={activeAgentId} isProcessing={isProcessing} />
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-3">
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md rounded-[0.875rem] h-full">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <FiCalendar className="w-4 h-4 text-blue-500" />
                    Extracted Events
                  </CardTitle>
                  {displayResults && (displayResults.events_found ?? 0) > 0 && (
                    <Badge className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50 font-medium text-xs">
                      {displayResults.events_found} event{displayResults.events_found !== 1 ? 's' : ''} found
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                {/* Loading State */}
                {isProcessing && (
                  <div className="flex flex-col items-center justify-center py-16 space-y-4">
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full border-4 border-blue-100 flex items-center justify-center">
                        <FiLoader className="w-7 h-7 text-blue-500 animate-spin" />
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-700">Analyzing messages...</p>
                      <p className="text-xs text-gray-400 mt-1">Extracting events and creating GitHub issues</p>
                    </div>
                  </div>
                )}

                {/* Error State */}
                {!isProcessing && error && (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center">
                      <FiAlertCircle className="w-7 h-7 text-red-400" />
                    </div>
                    <div className="text-center max-w-sm">
                      <p className="text-sm font-medium text-gray-700 mb-1">Something went wrong</p>
                      <p className="text-xs text-gray-500 leading-relaxed">{error}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl text-xs"
                      onClick={handleExtract}
                      disabled={!canSubmit}
                    >
                      Try Again
                    </Button>
                  </div>
                )}

                {/* Empty State */}
                {!isProcessing && !error && !displayResults && (
                  <div className="flex flex-col items-center justify-center py-16 space-y-4">
                    <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center">
                      <FiInbox className="w-7 h-7 text-gray-300" />
                    </div>
                    <div className="text-center max-w-xs">
                      <p className="text-sm font-medium text-gray-600 mb-1">No events extracted yet</p>
                      <p className="text-xs text-gray-400 leading-relaxed">
                        Paste WhatsApp messages on the left, configure your GitHub repository, and click "Extract & Export Events" to get started.
                      </p>
                    </div>
                    <p className="text-xs text-gray-400">
                      Or toggle "Sample Data" to see a preview
                    </p>
                  </div>
                )}

                {/* Results */}
                {!isProcessing && !error && displayResults && (
                  <ScrollArea className="max-h-[calc(100vh-280px)]">
                    <div className="space-y-5">
                      {/* Summary */}
                      {displayResults?.summary && (
                        <div className="bg-blue-50/60 rounded-xl p-4 border border-blue-100/60">
                          <div className="text-sm text-blue-800 tracking-[-0.01em] leading-[1.55]">
                            {renderMarkdown(displayResults.summary)}
                          </div>
                        </div>
                      )}

                      {/* Events List */}
                      {Array.isArray(displayResults?.events) && displayResults.events.length > 0 ? (
                        <div className="space-y-3">
                          {displayResults.events.map((event, index) => (
                            <EventCard key={`event-${index}-${event?.title ?? index}`} event={event} />
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <p className="text-sm text-gray-500">No events found in the messages.</p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
